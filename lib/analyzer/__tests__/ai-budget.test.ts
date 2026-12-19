jest.mock("server-only", () => ({}));

const ORIGINAL_ENV = process.env;

function configure(overrides: Partial<NodeJS.ProcessEnv> = {}) {
  process.env = {
    ...ORIGINAL_ENV,
    NODE_ENV: "production",
    AI_PROVIDER_LIMITS_CONFIRMED: "true",
    AI_PUBLIC_RATE_LIMIT_CONFIRMED: "true",
    AI_DAILY_CALL_LIMIT: "3",
    AI_MAX_CONCURRENT_CALLS: "1",
    ...overrides,
  };
}

beforeEach(() => {
  jest.resetModules();
  configure();
});

afterEach(() => {
  process.env = ORIGINAL_ENV;
  jest.restoreAllMocks();
});

it("denies production dispatch until a provider limit has been verified", async () => {
  configure({ AI_PROVIDER_LIMITS_CONFIRMED: undefined });
  const { withAIBudget, isAIDispatchConfigured } = await import("../ai-budget");
  expect(isAIDispatchConfigured()).toBe(false);
  const dispatch = jest.fn();
  await expect(withAIBudget(dispatch)).rejects.toMatchObject({ reason: "unavailable" });
  expect(dispatch).not.toHaveBeenCalled();
});

it("fails closed with an invalid limit", async () => {
  configure({ AI_MAX_CONCURRENT_CALLS: "0" });
  const { withAIBudget } = await import("../ai-budget");
  const dispatch = jest.fn();
  await expect(withAIBudget(dispatch)).rejects.toMatchObject({ reason: "unavailable" });
  expect(dispatch).not.toHaveBeenCalled();
});

it("enforces concurrency, counts failed provider attempts and resets at UTC midnight", async () => {
  const now = jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 11, 19, 23, 59));
  const { withAIBudget } = await import("../ai-budget");
  let release!: () => void;
  const active = withAIBudget(() => new Promise<void>((resolve) => { release = resolve; }));
  const dispatch = jest.fn(async () => "ok");
  await expect(withAIBudget(dispatch)).rejects.toMatchObject({ reason: "concurrent_limit" });
  expect(dispatch).not.toHaveBeenCalled();
  release();
  await active;
  await expect(withAIBudget(async () => { throw new Error("provider"); })).rejects.toThrow("provider");
  await expect(withAIBudget(dispatch)).resolves.toBe("ok");
  await expect(withAIBudget(dispatch)).rejects.toMatchObject({ reason: "daily_limit" });
  now.mockReturnValue(Date.UTC(2026, 11, 20, 0, 0));
  await expect(withAIBudget(dispatch)).resolves.toBe("ok");
});

it("keeps hosted dispatch closed without an independently verified per-client edge limit", async () => {
  configure({ AI_PUBLIC_RATE_LIMIT_CONFIRMED: undefined });
  const { withAIBudget, isAIDispatchConfigured } = await import("../ai-budget");
  const dispatch = jest.fn();
  expect(isAIDispatchConfigured()).toBe(false);
  await expect(withAIBudget(dispatch)).rejects.toMatchObject({ reason: "unavailable" });
  expect(dispatch).not.toHaveBeenCalled();
});

it("automatically limits a local Ollama session without configured overrides", async () => {
  configure({ NODE_ENV:"test", AI_DAILY_CALL_LIMIT: undefined, AI_MAX_CONCURRENT_CALLS: undefined });
  const { withAIBudget } = await import('../ai-budget');
  let done!: () => void;
  const first = withAIBudget(() => new Promise<void>(resolve => { done = resolve; }));
  const second = withAIBudget(async () => "ok");
  await expect(withAIBudget(async () => "held")).rejects.toMatchObject({reason:"concurrent_limit"});
  done();
  await Promise.all([first, second]);
  for (let i=0;i<58;i++) await withAIBudget(async () => "ok");
  await expect(withAIBudget(async () => "held")).rejects.toMatchObject({reason:"daily_limit"});
});
