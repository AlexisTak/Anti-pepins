import { resolveRedirects } from "../threat-intel";

describe("resolveRedirects", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("ne contacte pas une URL arbitraire", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch");

    await expect(resolveRedirects("https://example.com/page-test-ssrf")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retourne la destination finale sans la contacter", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: "https://example.com/destination-test-ssrf" },
      }),
    );

    await expect(resolveRedirects("https://bit.ly/test-ssrf-final")).resolves.toBe(
      "https://example.com/destination-test-ssrf",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://bit.ly/test-ssrf-final",
      expect.objectContaining({ method: "HEAD", redirect: "manual" }),
    );
  });

  it("refuse une destination locale", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: "http://127.0.0.1/admin-test-ssrf" },
      }),
    );

    await expect(resolveRedirects("https://tinyurl.com/test-ssrf-local")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("ne suit que les chaînes composées de raccourcisseurs connus", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://t.co/test-ssrf-chain" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://example.org/final-test-ssrf" },
        }),
      );

    await expect(resolveRedirects("https://bit.ly/test-ssrf-chain")).resolves.toBe(
      "https://example.org/final-test-ssrf",
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
