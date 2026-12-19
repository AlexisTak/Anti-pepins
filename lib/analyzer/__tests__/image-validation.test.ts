import { MAX_IMAGE_BYTES, validateImageDataUrl } from "../image-validation";

// Ordinary solid-color 3×2 test images generated locally with Sharp.
const png = "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEElEQVQImWP4oBEFQQxwFgBaUAitSyAuYAAAAABJRU5ErkJggg==";
const jpeg = "/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCAAKtz/9k=";
const webp = "UklGRjgAAABXRUJQVlA4ICwAAABwAQCdASoDAAIAAUAmJaACdAFAAAD+694owmknR/+BO//4E7//gTv/CBAAAA==";

test.each([["png", png], ["jpeg", jpeg], ["webp", webp]])(
  "accepts a small real %s image and reports its header dimensions and decoded byte count",
  (format, image) => {
    expect(validateImageDataUrl(`data:image/${format};base64,${image}`)).toEqual({
      mimeType: `image/${format}`, width: 3, height: 2, byteLength: Buffer.from(image, "base64").length,
    });
  },
);

test("rejects ordinary images with an incorrect declared format", () => {
  expect(validateImageDataUrl(`data:image/jpeg;base64,${png}`)).toBeNull();
  expect(validateImageDataUrl(`data:image/png;base64,${webp}`)).toBeNull();
  expect(validateImageDataUrl(`data:image/gif;base64,${png}`)).toBeNull();
});

test("rejects an incomplete upload and invalid base64 envelope", () => {
  expect(validateImageDataUrl(`data:image/png;base64,${png.slice(0, 20)}`)).toBeNull();
  expect(validateImageDataUrl(`data:image/png;base64,${png.slice(0, -1)}`)).toBeNull();
  expect(validateImageDataUrl(`data:image/png;base64,${png.slice(0, -4)}@@==`)).toBeNull();
  expect(validateImageDataUrl({})).toBeNull();
});

test("rejects an upload that exceeds the byte limit within the last base64 quartet", () => {
  const ordinaryBytes = Buffer.alloc(MAX_IMAGE_BYTES + 1, 0);
  Buffer.from(png, "base64").copy(ordinaryBytes);
  expect(validateImageDataUrl(`data:image/png;base64,${ordinaryBytes.toString("base64")}`)).toBeNull();
});

test.each(["UklGRh4AAABXRUJQVlA4TBEAAAAvAkAAEAdQlMJXq4CBiOh/AAA=", "UklGRloAAABXRUJQVlA4WAoAAAAQAAAAAgAAAQAAQUxQSAcAAAAAgICAgICAAFZQOCAsAAAAcAEAnQEqAwACAAFAJiWgAnQBQAAA/uveKMJpJ0f/gTv/+BO//4E7/wgQAAA="])(
  "accepts ordinary lossless and alpha WebP variants",
  (image) => {
    expect(validateImageDataUrl("data:image/webp;base64," + image)).toMatchObject({ width: 3, height: 2 });
  },
);

test("rejects a genuine image above the side limit", () => {
  const image = "iVBORw0KGgoAAAANSUhEUgAAEAEAAAABCAYAAACx4wBCAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAcElEQVR4nO3SMREAAAjEMOSg6dUgGQnIYMlQA73UdkYeMMAAAwwwwAADDDDAAAMMMMAAAwwwwAADDDDAAAMMMMAAAwwwwAADDDDAAAMMMMAAAwwwwAADDDDAAAMMMMAAAwwwwAADDDDAAAMMMJD3BwetkiPEC/UtSgAAAABJRU5ErkJggg==";
  expect(validateImageDataUrl("data:image/png;base64," + image)).toBeNull();
});
