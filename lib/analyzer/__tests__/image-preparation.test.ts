import sharp from "sharp";
import { MAX_ANALYSIS_IMAGE_BYTES, prepareImageForAnalysis } from "../image-preparation";

const privateArtist = "Fixture private artist";
const xmp = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" dc:creator="Fixture private XMP"/></rdf:RDF></x:xmpmeta>';

test.each(["png", "jpeg", "webp"] as const)(
  "retains pixels and orientation in %s without retaining general metadata",
  async (format) => {
    const source = sharp({ create: { width: 7, height: 5, channels: 3, background: "#438aae" } })
      .withMetadata({ orientation: 6 })
      .withExifMerge({ IFD0: { Artist: privateArtist } })
      .withXmp(xmp);
    if (format === "jpeg") source.jpeg({ progressive: true });
    else source.toFormat(format);
    const original = await source.toBuffer();
    const before = await sharp(original).metadata();
    expect(before.orientation).toBe(6);
    expect(original.includes(privateArtist)).toBe(true);
    expect(before.xmp).toBeDefined();

    const output = prepareImageForAnalysis(`data:image/${format};base64,${original.toString("base64")}`);
    expect(output).not.toBeNull();
    const prepared = Buffer.from(output!.split(",")[1], "base64");
    const after = await sharp(prepared).metadata();
    expect(after.orientation).toBe(6);
    expect(after.icc).toEqual(before.icc);
    expect(after.xmp).toBeUndefined();
    expect(prepared.includes(privateArtist)).toBe(false);
    expect(await sharp(prepared).raw().toBuffer()).toEqual(await sharp(original).raw().toBuffer());
  },
);

test("preserves ordinary transparent image pixels without adding EXIF", async () => {
  const original = await sharp({ create: { width: 7, height: 5, channels: 4, background: "#438aae77" } })
    .webp().toBuffer();
  const output = prepareImageForAnalysis(`data:image/webp;base64,${original.toString("base64")}`);
  expect(output).not.toBeNull();
  const prepared = Buffer.from(output!.split(",")[1], "base64");
  expect((await sharp(prepared).metadata()).exif).toBeUndefined();
  expect(await sharp(prepared).ensureAlpha().raw().toBuffer()).toEqual(await sharp(original).ensureAlpha().raw().toBuffer());
});

test("rejects images outside the transport budget, before processing them", async () => {
  const bytes = Buffer.alloc(1000 * 1000 * 3);
  // Deterministic noisy pixels generate a real PNG larger than the transport budget.
  let sample = 123456789;
  for (let i = 0; i < bytes.length; i++) {
    sample = (Math.imul(sample, 1664525) + 1013904223) >>> 0;
    bytes[i] = sample >>> 24;
  }
  const image = await sharp(bytes, { raw: { width: 1000, height: 1000, channels: 3 } }).png().toBuffer();
  expect(image.length).toBeGreaterThan(MAX_ANALYSIS_IMAGE_BYTES);
  expect(prepareImageForAnalysis(`data:image/png;base64,${image.toString("base64")}`)).toBeNull();
});

test("rejects a truncated PNG after header validation", async () => {
  const bytes = await sharp({ create: { width: 7, height: 5, channels: 3, background: "#438aae" } }).png().toBuffer();
  expect(prepareImageForAnalysis(`data:image/png;base64,${bytes.subarray(0, -12).toString("base64")}`)).toBeNull();
});
