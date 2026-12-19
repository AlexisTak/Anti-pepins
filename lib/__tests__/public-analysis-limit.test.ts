import { createPublicAnalysisLimiter, getPublicAnalysisClient } from '../public-analysis-limit';

it('caps concurrent requests and releases a permit only once', () => {
  const acquire = createPublicAnalysisLimiter(10, 1, () => 10);
  const a = acquire();
  expect(acquire()).toEqual({ retryAfter: 2 });
  if (!('release' in a)) throw Error('Missing permit');
  a.release();
  const b = acquire();
  expect(b).toHaveProperty('release');
  a.release();
  expect(acquire()).toEqual({ retryAfter: 2 });
});

it('limits a burst until the next window, even when requests finish quickly', () => {
  let time = 0;
  const acquire = createPublicAnalysisLimiter(2, 1, () => time);
  for (let i = 0; i < 2; i++) {
    const item = acquire();
    if (!('release' in item)) throw Error('Missing permit');
    item.release();
  }
  expect(acquire()).toEqual({ retryAfter: 60 });
  time = 59_999;
  expect(acquire()).toEqual({ retryAfter: 1 });
  time = 60_000;
  expect(acquire()).toHaveProperty('release');
});


it("applies an independent per-client quota without increasing the global quota", () => {
  let time = 0;
  const acquire = createPublicAnalysisLimiter(3, 10, () => time, 2);
  expect(acquire("client-a")).toHaveProperty("release");
  expect(acquire("client-a")).toHaveProperty("release");
  expect(acquire("client-a")).toEqual({ retryAfter: 60 });
  expect(acquire("client-b")).toHaveProperty("release");
  expect(acquire("client-c")).toEqual({ retryAfter: 60 });
  time = 60_000;
  expect(acquire("client-a")).toHaveProperty("release");
});

it("uses a pseudonym only with Vercel and ignores non-single or fallback IP headers", async () => {
  const env = jest.replaceProperty(process, "env", { NODE_ENV:"test" });
  const a = new Headers({ "x-forwarded-for":"192.0.2.1" });
  try {
    expect(await getPublicAnalysisClient(a)).toBeUndefined();
    process.env.VERCEL = "1";
    const k = await getPublicAnalysisClient(a);
    expect(k).toMatch(/^[a-f0-9]{64}$/);
    expect(await getPublicAnalysisClient(a)).toBe(k);
    expect(await getPublicAnalysisClient(new Headers({ "x-forwarded-for":"192.0.2.2" }))).not.toBe(k);
    const shared = await getPublicAnalysisClient(new Headers());
    expect(await getPublicAnalysisClient(new Headers({ "x-real-ip":"192.0.2.1" }))).toBe(shared);
    expect(await getPublicAnalysisClient(new Headers({ "x-forwarded-for":"192.0.2.1, 192.0.2.2" }))).toBe(shared);
  } finally { env.restore(); }
});
