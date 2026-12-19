import { resolveCoverDimensions } from "../cover-dimensions";
import { PostFrontmatter } from "../schema";

const coverSchema = PostFrontmatter.shape.cover;

test("measures the real local asset instead of trusting or inventing a ratio", async () => {
  const input = coverSchema.parse({ src: "/brand-wordmark.webp", alt: "Illustration de test", width: 100, height: 100 })!;
  expect(await resolveCoverDimensions(input)).toEqual({ width: 480, height: 214 });
});

test("supports a configured remote cover without a network request", async () => {
  const input = coverSchema.parse({ src: "https://example.org/cover.webp", alt: "Illustration de test", width: 600, height: 400 })!;
  expect(await resolveCoverDimensions(input)).toEqual({ width: 600, height: 400 });
});

test("requires valid dimensions in pairs and always for a remote cover", () => {
  expect(coverSchema.safeParse({ src: "/brand-wordmark.webp", alt: "Illustration", width: 329 }).success).toBe(false);
  expect(coverSchema.safeParse({ src: "/brand-wordmark.webp", alt: "Illustration", width: 0, height: 1 }).success).toBe(false);
  expect(coverSchema.safeParse({ src: "https://example.org/cover.webp", alt: "Illustration" }).success).toBe(false);
});

test("does not invent a ratio for a missing local cover", async () => {
  const input = coverSchema.parse({ src: "/missing-cover.webp", alt: "Illustration de test" })!;
  expect(await resolveCoverDimensions(input)).toBeNull();
});
