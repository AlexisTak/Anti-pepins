import { readFile } from "node:fs/promises";
import sharp from "sharp";

it("publishes the new tab icon in three usable pixel sizes", async () => {
  const file = await readFile("app/favicon.ico");
  expect(file.readUInt16LE(2)).toBe(1);
  expect(file.readUInt16LE(4)).toBe(3);
  for (const [i, size] of [16, 32, 48].entries()) {
    const entry = 6 + 16 * i;
    const start = file.readUInt32LE(entry + 12);
    const length = file.readUInt32LE(entry + 8);
    await expect(sharp(file.subarray(start, start + length)).metadata())
      .resolves.toMatchObject({ format: "png", width: size, height: size, hasAlpha: true });
  }
});

it("keeps install icons in sync with the manifest, not just their filenames", async () => {
  const manifest = JSON.parse(await readFile("public/site.webmanifest", "utf8"));
  expect(manifest.icons.map(({ sizes }: {sizes: string}) => sizes)).toEqual(["192x192", "512x512"]);
  for (const entry of manifest.icons) {
    const [width, height] = entry.sizes.split("x").map(Number);
    await expect(sharp("public" + entry.src).metadata()).resolves.toMatchObject({ format: "png", width, height });
  }
  await expect(sharp("public/apple-touch-icon.png").metadata()).resolves.toMatchObject({width:180,height:180});
  await expect(sharp("public/brand-wordmark.webp").metadata()).resolves.toMatchObject({width:480,height:214});
});
