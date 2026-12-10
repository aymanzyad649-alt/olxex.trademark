import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

type RateLimitPolicy = {
  name: string;
  limit: number;
  window: "15 m" | "1 h" | "1 m";
  identity?: string | null;
};

const limiters = new Map<string, Ratelimit>();
const localLimiters = new Map<string, { count: number; reset: number }>();
let redis: Redis | null = null;
let missingConfigurationLogged = false;

function windowMilliseconds(window: RateLimitPolicy["window"]): number {
  if (window === "1 m") return 60_000;
  if (window === "15 m") return 15 * 60_000;
  return 60 * 60_000;
}

function enforceLocalRateLimit(
  identity: string,
  secret: string,
  policy: RateLimitPolicy,
): NextResponse | null {
  const now = Date.now();
  const reset = now + windowMilliseconds(policy.window);
  const identifier = createHmac("sha256", secret)
    .update(`${policy.name}:${identity}`)
    .digest("hex");
  const key = `${policy.name}:${identifier}`;
  const current = localLimiters.get(key);
  const entry = !current || current.reset <= now
    ? { count: 0, reset }
    : current;

  if (localLimiters.size > 10_000) {
    for (const [entryKey, value] of localLimiters) {
      if (value.reset <= now) localLimiters.delete(entryKey);
    }
  }

  entry.count += 1;
  localLimiters.set(key, entry);
  if (entry.count <= policy.limit) return null;

  const retryAfter = Math.max(1, Math.ceil((entry.reset - now) / 1000));
  return NextResponse.json(
    { error: "Ø¹Ø¯Ø¯ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø§Øª ÙƒØ¨ÙŠØ±Ø› Ø§Ù†ØªØ¸Ø± Ù‚Ù„ÙŠÙ„Ù‹Ø§ Ø«Ù… Ø£Ø¹Ø¯ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "RateLimit-Limit": String(policy.limit),
        "RateLimit-Remaining": "0",
        "RateLimit-Reset": String(Math.ceil(entry.reset / 1000)),
      },
    },
  );
}

export function getClientIp(request: Request): string | null {
  const rawTrustedProxyHops = process.env.TRUSTED_PROXY_HOPS;
  if (!rawTrustedProxyHops || !/^[1-9]\d*$/.test(rawTrustedProxyHops)) return null;

  const trustedProxyHops = Number(rawTrustedProxyHops);
  if (!Number.isSafeInteger(trustedProxyHops)) return null;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (!forwarded) {
    // @ts-expect-error - request.ip is provided by the hosting runtime
    const directIp = request.ip;
    return directIp && isIP(directIp) ? directIp : null;
  }

  const chain = forwarded.split(",").map((address) => address.trim());
  const clientIndex = chain.length - trustedProxyHops;
  if (clientIndex < 0) return null;

  const candidate = chain[clientIndex];
  if (isIP(candidate)) return candidate;

  // Next/Railway exposes the connection address at runtime even when proxy
  // headers are not copied onto the Web Request object.
  // @ts-expect-error - request.ip is provided by the hosting runtime
  const directIp = request.ip;
  return directIp && isIP(directIp) ? directIp : null;
}

export async function getCredentialEmail(request: Request): Promise<string | null> {
  const rawLength = request.headers.get("content-length");
  const contentLength = rawLength ? Number(rawLength) : Number.NaN;
  if (!Number.isFinite(contentLength) || contentLength > 8192) return null;

  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
      const email = (await request.clone().formData()).get("email");
      return typeof email === "string" && email.length <= 254
        ? email.trim().toLowerCase()
        : null;
    }

    if (contentType.includes("application/json")) {
      const body: unknown = await request.clone().json();
      if (typeof body !== "object" || body === null || !("email" in body)) return null;
      const email = body.email;
      return typeof email === "string" && email.length <= 254
        ? email.trim().toLowerCase()
        : null;
    }
  } catch {
    return null;
  }

  return null;
}

function getLimiter(policy: RateLimitPolicy): Ratelimit {
  const cacheKey = `${policy.name}:${policy.limit}:${policy.window}`;
  const existing = limiters.get(cacheKey);
  if (existing) return existing;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Upstash Redis environment variables are missing.");

  if (!redis) redis = new Redis({ url, token });

  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(policy.limit, policy.window),
    prefix: `olxex:rate-limit:${policy.name}`,
  });
  limiters.set(cacheKey, limiter);
  return limiter;
}

function unavailableResponse(): NextResponse {
  return NextResponse.json(
    { error: "خدمة الحماية غير متاحة مؤقتًا؛ حاول لاحقًا." },
    { status: 503 },
  );
}

export async function enforceRateLimit(
  request: Request,
  policy: RateLimitPolicy,
): Promise<NextResponse | null> {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  const identity = policy.identity ?? getClientIp(request);
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!secret || secret.length < 32 || !identity) {
    if (process.env.NODE_ENV !== "production") {
      if (!missingConfigurationLogged) {
        console.warn("Rate limiting is bypassed locally until Upstash and AUTH_SECRET are configured.");
        missingConfigurationLogged = true;
      }
      return null;
    }

    return unavailableResponse();
  }

  if (!url || !token) return enforceLocalRateLimit(identity, secret, policy);

  const identifier = createHmac("sha256", secret)
    .update(`${policy.name}:${identity}`)
    .digest("hex");

  try {
    const result = await getLimiter(policy).limit(identifier);
    if (result.success) return null;

    const retryAfter = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
    return NextResponse.json(
      { error: "عدد المحاولات كبير؛ انتظر قليلًا ثم أعد المحاولة." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "RateLimit-Limit": String(result.limit),
          "RateLimit-Remaining": String(result.remaining),
          "RateLimit-Reset": String(Math.ceil(result.reset / 1000)),
        },
      },
    );
  } catch (error) {
    console.error(`Rate limit backend request failed for ${policy.name}:`, error);
    return unavailableResponse();
  }
}
