import { describe, expect, it, vi } from "vitest";
import { isDemoAccountDisabled } from "../src/lib/demo-account-policy";
import { enforceRateLimit, getClientIp, getCredentialEmail } from "../src/lib/rate-limit";
import { getSafeCallbackUrl } from "../src/lib/safe-callback-url";

describe("safe login callback URLs", () => {
  it("preserves an internal path, query, and fragment", () => {
    expect(getSafeCallbackUrl("/dashboard?tab=saved#list")).toBe(
      "/dashboard?tab=saved#list",
    );
  });

  it.each([
    "//attacker.example/path",
    "///attacker.example/path",
    "https://attacker.example/path",
    "/\\attacker.example/path",
  ])("rejects an external callback URL: %s", (callbackUrl) => {
    expect(getSafeCallbackUrl(callbackUrl)).toBe("/");
  });
});

describe("demo-account policy", () => {
  it.each(["demo@olx.local", "SARA@OLX.LOCAL"])(
    "keeps seeded demo account %s usable by default",
    (email) => {
      expect(isDemoAccountDisabled(email)).toBe(false);
    },
  );

  it("allows local demo accounts outside production", () => {
    expect(isDemoAccountDisabled("demo@olx.local")).toBe(false);
  });

  it("does not disable regular accounts", () => {
    expect(isDemoAccountDisabled("customer@example.com")).toBe(false);
  });

  it("can be turned off explicitly with DISABLE_DEMO_ACCOUNT", () => {
    vi.stubEnv("DISABLE_DEMO_ACCOUNT", "true");

    try {
      expect(isDemoAccountDisabled("demo@olx.local")).toBe(true);
      expect(isDemoAccountDisabled("customer@example.com")).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("rate-limit request identification and configuration", () => {
  it.each([
    {
      trustedProxyHops: "1",
      forwardedFor: "203.0.113.7, 198.51.100.8",
      expectedClientIp: "198.51.100.8",
    },
    {
      trustedProxyHops: "2",
      forwardedFor: "203.0.113.7, 198.51.100.8, 192.0.2.9",
      expectedClientIp: "198.51.100.8",
    },
  ])(
    "ignores attacker-supplied prefixes when trusted proxies append observed addresses",
    ({ trustedProxyHops, forwardedFor, expectedClientIp }) => {
      vi.stubEnv("TRUSTED_PROXY_HOPS", trustedProxyHops);

      try {
        const request = new Request("https://olxex.invalid/api/register", {
          headers: { "x-forwarded-for": forwardedFor },
        });
        expect(getClientIp(request)).toBe(expectedClientIp);
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );

  it("uses the address before configured trusted proxy hops and normalizes credential email", async () => {
    vi.stubEnv("TRUSTED_PROXY_HOPS", "1");

    try {
      const request = new Request("https://olxex.invalid/api/auth/callback/credentials", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "content-length": "32",
          "x-forwarded-for": "203.0.113.7, 198.51.100.8",
        },
        body: "email=Test%40Example.com&password=x",
      });

      expect(getClientIp(request)).toBe("198.51.100.8");
      await expect(getCredentialEmail(request)).resolves.toBe("test@example.com");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("does not trust forwarded addresses without a configured proxy chain", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TRUSTED_PROXY_HOPS", "");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    vi.stubEnv("AUTH_SECRET", "test-secret-that-is-at-least-32-characters");

    try {
      const request = new Request("https://olxex.invalid/api/register", {
        headers: { "x-forwarded-for": "203.0.113.7, 198.51.100.8" },
      });
      expect(getClientIp(request)).toBeNull();

      const response = await enforceRateLimit(request, {
        name: "test",
        limit: 1,
        window: "1 m",
      });
      expect(response?.status).toBe(503);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("rejects malformed or too-short forwarded chains", () => {
    vi.stubEnv("TRUSTED_PROXY_HOPS", "2");

    try {
      const shortChain = new Request("https://olxex.invalid/api/register", {
        headers: { "x-forwarded-for": "198.51.100.8" },
      });
      const invalidClient = new Request("https://olxex.invalid/api/register", {
        headers: { "x-forwarded-for": "203.0.113.7,not-an-ip" },
      });

      expect(getClientIp(shortChain)).toBeNull();
      vi.stubEnv("TRUSTED_PROXY_HOPS", "1");
      expect(getClientIp(invalidClient)).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("fails closed in production when Upstash is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("NEXTAUTH_SECRET", "");

    try {
      const request = new Request("https://olxex.invalid/api/register", {
        headers: { "x-forwarded-for": "203.0.113.7" },
      });
      const response = await enforceRateLimit(request, {
        name: "test",
        limit: 1,
        window: "1 m",
      });

      expect(response?.status).toBe(503);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
