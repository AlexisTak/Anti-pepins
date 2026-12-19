/** Conservative header limits for attachments passed to the image analyzer. */
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 4096;
export const MAX_IMAGE_PIXELS = 12_000_000;
const MAX_JPEG_HEADER_BYTES = 256 * 1024;
const MAX_BASE64_CHARS = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;

type ImageMimeType = "image/png" | "image/jpeg" | "image/webp";
type Dimensions = { width: number; height: number };
export type ValidatedImage = Dimensions & { mimeType: ImageMimeType; byteLength: number };

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const MIME_HEADER = /^data:(image\/(?:png|jpeg|webp));base64,/;
const BASE64_INVALID = /[^A-Za-z0-9+/]/;

class ImageBytes {
  constructor(private readonly encoded: string, readonly length: number) {}

  at(offset: number): number {
    const start = Math.floor(offset / 3) * 4;
    const position = offset % 3;
    const a = BASE64_ALPHABET.indexOf(this.encoded[start + position]);
    const b = BASE64_ALPHABET.indexOf(this.encoded[start + position + 1]);
    return ((a << ((position + 1) * 2)) | (b >>> (4 - position * 2))) & 255;
  }

  matches(offset: number, sig: readonly number[] | string): boolean {
    if (offset + sig.length > this.length) return false;
    for (let i = 0; i < sig.length; i++) {
      if (this.at(offset + i) !== (typeof sig === "string" ? sig.charCodeAt(i) : sig[i])) return false;
    }
    return true;
  }

  be16(at: number): number { return this.at(at) * 256 + this.at(at + 1); }
  be32(at: number): number { return this.be16(at) * 65536 + this.be16(at + 2); }
  le16(at: number): number { return this.at(at) + this.at(at + 1) * 256; }
  le24(at: number): number { return this.le16(at) + this.at(at + 2) * 65536; }
  le32(at: number): number { return this.le16(at) + this.le16(at + 2) * 65536; }
}

function pngDimensions(bytes: ImageBytes): Dimensions | null {
  if (
    bytes.length < 33 ||
    !bytes.matches(0, [137, 80, 78, 71, 13, 10, 26, 10]) ||
    bytes.be32(8) !== 13 ||
    !bytes.matches(12, "IHDR")
  ) return null;
  return { width: bytes.be32(16), height: bytes.be32(20) };
}

function jpegDimensions(bytes: ImageBytes): Dimensions | null {
  if (!bytes.matches(0, [255, 216])) return null;
  let offset = 2;
  const limit = Math.min(bytes.length, MAX_JPEG_HEADER_BYTES);
  while (offset + 3 < limit) {
    if (bytes.at(offset++) !== 255) return null;
    while (offset < limit && bytes.at(offset) === 255) offset++;
    if (offset + 2 >= limit) return null;

    const marker = bytes.at(offset++);
    // Scan/end without a frame, or a marker without a length where none is expected.
    if (marker === 0 || marker === 1 || (marker >= 0xd0 && marker <= 0xda)) return null;
    const length = bytes.be16(offset);
    if (length < 2 || offset + length > limit) return null;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      // Length, precision, dimensions and count must all exist before component descriptors.
      if (length < 8) return null;
      const components = bytes.at(offset + 7);
      if (components === 0 || length !== 8 + components * 3) return null;
      return { width: bytes.be16(offset + 5), height: bytes.be16(offset + 3) };
    }
    offset += length;
  }
  return null;
}

function webpDimensions(bytes: ImageBytes): Dimensions | null {
  if (
    bytes.length < 20 || !bytes.matches(0, "RIFF") || !bytes.matches(8, "WEBP") ||
    bytes.le32(4) + 8 !== bytes.length
  ) return null;
  const chunkSize = bytes.le32(16);
  if (20 + chunkSize + (chunkSize % 2) > bytes.length) return null;
  if (bytes.matches(12, "VP8X")) {
    if (chunkSize !== 10 || bytes.length <= 30) return null;
    return { width: bytes.le24(24) + 1, height: bytes.le24(27) + 1 };
  }
  if (bytes.matches(12, "VP8L")) {
    if (chunkSize < 5 || bytes.at(20) !== 0x2f) return null;
    const packed = bytes.le32(21);
    if ((packed >>> 29) !== 0) return null;
    return { width: (packed & 0x3fff) + 1, height: ((packed >>> 14) & 0x3fff) + 1 };
  }
  if (bytes.matches(12, "VP8 ")) {
    if (chunkSize < 10 || (bytes.at(20) & 1) !== 0 || !bytes.matches(23, [0x9d, 0x01, 0x2a])) return null;
    return { width: bytes.le16(26) & 0x3fff, height: bytes.le16(28) & 0x3fff };
  }
  return null;
}

/**
 * Validates the data URL envelope, matching file signature, and declared dimensions.
 * Does not decode pixels, validate every chunk/frame, or strip metadata.
 */
export function validateImageDataUrl(value: unknown): ValidatedImage | null {
  if (typeof value !== "string" || value.length > MAX_BASE64_CHARS + 23) return null;
  const match = MIME_HEADER.exec(value);
  if (!match) return null;

  const mimeType = match[1] as ImageMimeType;
  const encoded = value.slice(match[0].length);
  if (encoded.length === 0 || encoded.length > MAX_BASE64_CHARS || encoded.length % 4 !== 0) return null;

  const padding = encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0;
  const significant = encoded.length - padding;
  if (BASE64_INVALID.test(encoded.slice(0, significant))) return null;
  if (padding !== 0) {
    const last = BASE64_ALPHABET.indexOf(encoded[significant - 1]);
    if ((last & (padding === 2 ? 15 : 3)) !== 0) return null;
  }

  const byteLength = encoded.length / 4 * 3 - padding;
  if (byteLength > MAX_IMAGE_BYTES) return null;
  const bytes = new ImageBytes(encoded, byteLength);
  const dims = mimeType === "image/png" ? pngDimensions(bytes)
    : mimeType === "image/jpeg" ? jpegDimensions(bytes) : webpDimensions(bytes);
  if (
    !dims || dims.width < 1 || dims.height < 1 ||
    dims.width > MAX_IMAGE_SIDE || dims.height > MAX_IMAGE_SIDE ||
    dims.width * dims.height > MAX_IMAGE_PIXELS
  ) return null;

  return { ...dims, mimeType, byteLength };
}
