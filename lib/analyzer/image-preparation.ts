import { validateImageDataUrl } from "./image-validation";

/** Leaves room for the base64 and the other fields in the request envelope. */
export const MAX_ANALYSIS_IMAGE_BYTES = 2_500_000;
const MAX_ANALYSIS_BASE64_CHARS = Math.ceil(MAX_ANALYSIS_IMAGE_BYTES / 3) * 4;
const MAX_PARTS = 4096;

const PNG_RENDERING_CHUNKS = new Set([
  "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP",
  "sBIT", "sRGB", "cICP", "mDCV", "cLLI", "bKGD", "pHYs", "acTL", "fcTL", "fdAT",
]);
const WEBP_RENDERING_CHUNKS = new Set(["VP8 ", "VP8L", "ICCP", "ALPH", "ANIM"]);
const EXIF_HEADER = Uint8Array.of(69, 120, 105, 102, 0, 0);

function matches(data: Uint8Array, offset: number, sig: string): boolean {
  if (offset + sig.length > data.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (data[offset + i] !== sig.charCodeAt(i)) return false;
  }
  return true;
}

function view(data: Uint8Array): DataView {
  return new DataView(data.buffer, data.byteOffset, data.byteLength);
}

function join(parts: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function writeTag(data: Uint8Array, offset: number, tag: string): void {
  for (let i = 0; i < tag.length; i++) data[offset + i] = tag.charCodeAt(i);
}

/** Extract only IFD0 Orientation. No other EXIF field is copied or followed. */
function readOrientation(data: Uint8Array): number {
  const bytes = matches(data, 0, "Exif\0\0") ? data.subarray(6) : data;
  if (bytes.length < 8) return 1;
  const little = matches(bytes, 0, "II");
  if (!little && !matches(bytes, 0, "MM")) return 1;
  const tiff = view(bytes);
  if (tiff.getUint16(2, little) !== 42) return 1;
  const ifd = tiff.getUint32(4, little);
  if (ifd < 8 || ifd > bytes.length - 2) return 1;
  const count = tiff.getUint16(ifd, little);
  if (count > 1024 || ifd + 2 + count * 12 > bytes.length) return 1;
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (tiff.getUint16(entry, little) !== 0x112) continue;
    if (tiff.getUint16(entry + 2, little) !== 3 || tiff.getUint32(entry + 4, little) !== 1) return 1;
    const orientation = tiff.getUint16(entry + 8, little);
    return orientation >= 2 && orientation <= 8 ? orientation : 1;
  }
  return 1;
}

function orientationTiff(orientation: number): Uint8Array {
  return Uint8Array.of(0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0,
    orientation, 0, 0, 0, 0, 0, 0, 0);
}

function pngExif(orientation: number): Uint8Array {
  const tiff = orientationTiff(orientation);
  const bytes = new Uint8Array(tiff.length + 12);
  view(bytes).setUint32(0, tiff.length);
  writeTag(bytes, 4, "eXIf");
  bytes.set(tiff, 8);
  let crc = 0xffffffff;
  for (const byte of bytes.subarray(4, bytes.length - 4)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  view(bytes).setUint32(bytes.length - 4, (crc ^ 0xffffffff) >>> 0);
  return bytes;
}

function preparePng(bytes: Uint8Array): Uint8Array | null {
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  const data = view(bytes);
  let hasOrientation = false;
  for (let start = 8, count = 0; start + 12 <= bytes.length && count < MAX_PARTS; count++) {
    const length = data.getUint32(start);
    const end = start + length + 12;
    if (end > bytes.length) return null;
    const tag = String.fromCharCode(...bytes.subarray(start + 4, start + 8));
    if (PNG_RENDERING_CHUNKS.has(tag)) {
      parts.push(bytes.subarray(start, end));
    } else if (tag === "eXIf" && !hasOrientation) {
      const orientation = readOrientation(bytes.subarray(start + 8, end - 4));
      if (orientation > 1) {
        parts.push(pngExif(orientation));
        hasOrientation = true;
      }
    } else if ((bytes[start + 4] & 32) === 0) {
      // Do not silently drop an unknown critical chunk.
      return null;
    }
    if (tag === "IEND") return length === 0 ? join(parts) : null;
    start = end;
  }
  return null;
}

function jpegExif(orientation: number): Uint8Array {
  const tiff = orientationTiff(orientation);
  return join([Uint8Array.of(0xff, 0xe1, 0, tiff.length + EXIF_HEADER.length + 2), EXIF_HEADER, tiff]);
}

function prepareJpeg(bytes: Uint8Array): Uint8Array | null {
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  const data = view(bytes);
  let offset = 2;
  let hasOrientation = false;
  let scan = false;
  for (let count = 0; offset + 1 < bytes.length && count < MAX_PARTS; count++) {
    if (scan) {
      const scanStart = offset;
      while (offset + 1 < bytes.length) {
        if (bytes[offset] !== 0xff) { offset++; continue; }
        let marker = offset + 1;
        while (marker < bytes.length && bytes[marker] === 0xff) marker++;
        if (marker === bytes.length) return null;
        if (bytes[marker] === 0 || (bytes[marker] >= 0xd0 && bytes[marker] <= 0xd7)) {
          offset = marker + 1;
          continue;
        }
        break;
      }
      parts.push(bytes.subarray(scanStart, offset));
      scan = false;
    }
    const start = offset;
    if (bytes[offset++] !== 0xff) return null;
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) return null;
    const marker = bytes[offset++];
    if (marker === 0xd9) return join([...parts, Uint8Array.of(0xff, 0xd9)]);
    if (marker === 1) { parts.push(bytes.subarray(start, offset)); continue; }
    if (marker === 0 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || offset + 2 > bytes.length) return null;
    const length = data.getUint16(offset);
    const end = offset + length;
    if (length < 2 || end > bytes.length) return null;
    const payload = bytes.subarray(offset + 2, end);
    if (marker === 0xe1 && matches(payload, 0, "Exif\0\0") && !hasOrientation) {
      const orientation = readOrientation(payload);
      if (orientation > 1) {
        parts.push(jpegExif(orientation));
        hasOrientation = true;
      }
    } else if (marker === 0xe0 && payload.length >= 14 && matches(payload, 0, "JFIF\0")) {
      const header = payload.slice(0, 14);
      header[12] = header[13] = 0; // Discard the optional JFIF thumbnail.
      parts.push(join([Uint8Array.of(0xff, 0xe0, 0, 16), header]));
    } else if ((marker === 0xe2 && matches(payload, 0, "ICC_PROFILE\0"))
      || (marker === 0xee && payload.length === 12 && matches(payload, 0, "Adobe"))
      || (marker !== 0xfe && (marker < 0xe0 || marker > 0xef))) {
      parts.push(bytes.subarray(start, end));
    }
    scan = marker === 0xda;
    offset = end;
  }
  return null;
}

function webpChunk(tag: string, payload: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(8 + payload.length + (payload.length % 2));
  writeTag(bytes, 0, tag);
  view(bytes).setUint32(4, payload.length, true);
  bytes.set(payload, 8);
  return bytes;
}

function prepareWebpFrame(payload: Uint8Array): Uint8Array | null {
  if (payload.length < 16) return null;
  const parts: Uint8Array[] = [payload.subarray(0, 16)];
  const data = view(payload);
  let offset = 16;
  for (let count = 0; offset + 8 <= payload.length && count < MAX_PARTS; count++) {
    const length = data.getUint32(offset + 4, true);
    const end = offset + length + 8 + (length % 2);
    if (end > payload.length) return null;
    const tag = String.fromCharCode(...payload.subarray(offset, offset + 4));
    if (tag === "ALPH" || tag === "VP8 " || tag === "VP8L") parts.push(payload.subarray(offset, end));
    offset = end;
  }
  return offset === payload.length ? join(parts) : null;
}

function prepareWebp(bytes: Uint8Array): Uint8Array | null {
  const header = bytes.slice(0, 12);
  const parts: Uint8Array[] = [header];
  const data = view(bytes);
  let extended: Uint8Array | undefined;
  let hasOrientation = false;
  let offset = 12;
  for (let count = 0; offset + 8 <= bytes.length && count < MAX_PARTS; count++) {
    const length = data.getUint32(offset + 4, true);
    const end = offset + length + 8 + (length % 2);
    if (end > bytes.length) return null;
    const tag = String.fromCharCode(...bytes.subarray(offset, offset + 4));
    const payload = bytes.subarray(offset + 8, offset + 8 + length);
    if (tag === "VP8X") {
      if (offset !== 12 || length !== 10) return null;
      extended = bytes.slice(offset, end);
      extended[8] &= ~0x0c; // Clear EXIF and XMP feature bits until retained data is known.
      parts.push(extended);
    } else if (tag === "EXIF" && extended && !hasOrientation) {
      const orientation = readOrientation(payload);
      if (orientation > 1) {
        parts.push(webpChunk("EXIF", orientationTiff(orientation)));
        extended[8] |= 0x08;
        hasOrientation = true;
      }
    } else if (tag === "ANMF") {
      const frame = prepareWebpFrame(payload);
      if (!frame) return null;
      parts.push(webpChunk(tag, frame));
    } else if (WEBP_RENDERING_CHUNKS.has(tag)) {
      parts.push(bytes.subarray(offset, end));
    }
    offset = end;
  }
  if (offset !== bytes.length) return null;
  view(header).setUint32(4, parts.reduce((sum, part) => sum + part.length, -8), true);
  return join(parts);
}

/** Edge-safe container rewrite: keeps rendering data, not general metadata. */
export function prepareImageForAnalysis(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_ANALYSIS_BASE64_CHARS + 23) return null;
  const info = validateImageDataUrl(value);
  if (!info || info.byteLength > MAX_ANALYSIS_IMAGE_BYTES) return null;
  const raw = atob(value.slice(value.indexOf(",") + 1));
  const decoded = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) decoded[i] = raw.charCodeAt(i);
  const prepared = info.mimeType === "image/png" ? preparePng(decoded)
    : info.mimeType === "image/jpeg" ? prepareJpeg(decoded) : prepareWebp(decoded);
  if (!prepared || prepared.length > MAX_ANALYSIS_IMAGE_BYTES) return null;
  // Encode chunks divisible by three so intermediate base64 chunks need no padding.
  const chunks: string[] = [];
  for (let i = 0; i < prepared.length; i += 12_288) {
    chunks.push(btoa(String.fromCharCode(...prepared.subarray(i, i + 12_288))));
  }
  return `data:${info.mimeType};base64,${chunks.join("")}`;
}
