import "server-only";

type BudgetReason = "daily_limit" | "concurrent_limit" | "unavailable";

export class AIBudgetError extends Error {
  constructor(public readonly reason: BudgetReason) {
    super("Analyse IA temporairement indisponible.");
    this.name = "AIBudgetError";
  }
}

let day = -1;
let used = 0;
let active = 0;

function limit(value: string | undefined, maximum: number): number {
  if (!value || !/^[1-9][0-9]*$/.test(value)) throw new AIBudgetError("unavailable");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) throw new AIBudgetError("unavailable");
  return parsed;
}

export function isAIDispatchConfigured(): boolean {
  const daily = process.env.AI_DAILY_CALL_LIMIT;
  const concurrent = process.env.AI_MAX_CONCURRENT_CALLS;
  const production = process.env.NODE_ENV === "production";
  if (production && (
    process.env.AI_PROVIDER_LIMITS_CONFIRMED !== "true" || process.env.AI_PUBLIC_RATE_LIMIT_CONFIRMED !== "true"
  )) return false;
  if (!production && daily === undefined && concurrent === undefined) return true;
  try {
    limit(daily, 100_000);
    limit(concurrent, 100);
    return true;
  } catch {
    return false;
  }
}

/**
 * Per-process limits on physical provider attempts, with no request data.
 * Global limits must be set outside the app before enabling production dispatch.
 */
export async function withAIBudget<T>(dispatch: () => Promise<T>): Promise<T> {
  const dailyConfig = process.env.AI_DAILY_CALL_LIMIT;
  const concurrentConfig = process.env.AI_MAX_CONCURRENT_CALLS;
  const production = process.env.NODE_ENV === "production";
  if (production && (
    process.env.AI_PROVIDER_LIMITS_CONFIRMED !== "true" || process.env.AI_PUBLIC_RATE_LIMIT_CONFIRMED !== "true"
  )) {
    throw new AIBudgetError("unavailable");
  }
  const localDefaults = !production && dailyConfig === undefined && concurrentConfig === undefined;
  const daily = localDefaults ? 60 : limit(dailyConfig, 100_000);
  const concurrent = localDefaults ? 2 : limit(concurrentConfig, 100);
  const currentDay = Math.floor(Date.now() / 86_400_000);
  if (currentDay > day) {
    day = currentDay;
    used = 0;
  }
  if (used >= daily) throw new AIBudgetError("daily_limit");
  if (active >= concurrent) throw new AIBudgetError("concurrent_limit");
  used += 1;
  active += 1;
  try {
    return await dispatch();
  } finally {
    active -= 1;
  }
}
