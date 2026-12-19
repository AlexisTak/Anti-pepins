import type { NextConfig } from "next";
import nextConfig from "./next.config";

jest.mock("botid/next/config", () => ({
  withBotId: (config: NextConfig) => config,
}));

const CSP = "Content-Security-Policy";
const REPORT_ONLY = "Content-Security-Policy-Report-Only";

afterEach(() => {
  jest.restoreAllMocks();
});

async function securityHeaders(
  mode: "development" | "production",
  extra: Partial<NodeJS.ProcessEnv> = {},
) {
  jest.replaceProperty(process, "env", { NODE_ENV: mode, ...extra });
  if (!nextConfig.headers) throw new Error("Missing Next security headers");
  const rules = await nextConfig.headers();

  const named = (source: string) => {
    const rule = rules.find((entry) => entry.source === source);
    if (!rule) throw new Error(`Missing rule ${source}`);
    return Object.fromEntries(rule.headers.map(({ key, value }) => [key, value] as const));
  };

  return { publicHeaders: named("/(.*)"), sources: rules.map(rule => rule.source) };
}

function directive(policy: string, name: string) {
  return policy.split("; ").find((entry) => entry.startsWith(`${name} `))?.split(" ").slice(1);
}

test("production forbids eval and handler attributes without allowing old CAPTCHA or storage origins", async () => {
  const { publicHeaders } = await securityHeaders("production", {
    NEXT_PUBLIC_SUPABASE_URL: "https://test-project.supabase.co",
  });
  const policy = publicHeaders[CSP];

  expect(directive(policy, "script-src")).toEqual([
    "'self'", "'unsafe-inline'", "https://va.vercel-scripts.com",
  ]);
  expect(directive(policy, "script-src-attr")).toEqual(["'none'"]);
  expect(directive(policy, "frame-src")).toEqual(["'self'"]);
  expect(directive(policy, "connect-src")).toEqual([
    "'self'", "https://vitals.vercel-insights.com",
  ]);
  expect(publicHeaders[REPORT_ONLY]).toBeUndefined();
});

test("eval is allowed in development only for the framework debug runtime", async () => {
  const { publicHeaders } = await securityHeaders("development", { CSP_STRICT_REPORT_ONLY: "1" });
  expect(directive(publicHeaders[CSP], "script-src")).toContain("'unsafe-eval'");
  expect(publicHeaders[REPORT_ONLY]).toBeUndefined();
});

test("public framing restrictions remain active without a dedicated admin rule", async () => {
  const { publicHeaders, sources } = await securityHeaders("production");
  expect(directive(publicHeaders[CSP], "frame-ancestors")).toEqual(["'self'"]);
  expect(publicHeaders["X-Frame-Options"]).toBe("SAMEORIGIN");
  expect(sources).toEqual(["/(.*)"]);
});

test("the optional dry run observes blocked inline scripts but leaves the enforced policy in place", async () => {
  const { publicHeaders } = await securityHeaders("production", { CSP_STRICT_REPORT_ONLY: "1" });
  expect(directive(publicHeaders[CSP], "script-src")).toContain("'unsafe-inline'");
  expect(directive(publicHeaders[REPORT_ONLY], "script-src")).not.toContain("'unsafe-inline'");
  expect(directive(publicHeaders[REPORT_ONLY], "frame-ancestors")).toEqual(["'self'"]);
  expect(publicHeaders[REPORT_ONLY]).not.toMatch(/(?:^|; )report-(?:uri|to) /);
});
