import { DEFAULT_SITE_URL, resolveSiteUrl } from "./site-url";

test("normalizes the configured HTTPS origin and keeps the optional public port", () => {
  expect(resolveSiteUrl("  https://Anti-Pepins.example.org/  ")).toBe("https://anti-pepins.example.org");
  expect(resolveSiteUrl("https://anti-pepins.example.org:8443")).toBe("https://anti-pepins.example.org:8443");
});
test.each([
  undefined, "", "http://localhost:3000", "https://localhost", "https://127.0.0.1",
  "https://example.org/preview", "https://example.org?", "https://example.org/#preview",
  "https://user:pass@example.org", "example.org", "https://invalid host", "https://valid.example.org\\other",
])("keeps the production fallback for invalid non-origins (%s)", (value) => {
  expect(resolveSiteUrl(value)).toBe(DEFAULT_SITE_URL);
});
