import { afterEach, describe, expect, it } from "vitest";

import { buildRateLimitHeaders, checkInMemoryRateLimit, getClientIp, resetInMemoryRateLimits } from "@/lib/rate-limit";

describe("getClientIp", () => {
  it("prefers platform-managed headers over x-forwarded-for", () => {
    const request = new Request("https://victorlperez.com/api/explore/geocode", {
      headers: {
        "x-forwarded-for": "198.51.100.99",
        "x-real-ip": "203.0.113.10",
        "x-vercel-forwarded-for": "192.0.2.5, 192.0.2.6",
      },
    });

    expect(getClientIp(request)).toBe("192.0.2.5");
  });

  it("falls back to x-real-ip, then x-forwarded-for, then unknown", () => {
    const withRealIp = new Request("https://victorlperez.com", {
      headers: { "x-real-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.99" },
    });
    expect(getClientIp(withRealIp)).toBe("203.0.113.10");

    const withForwarded = new Request("https://victorlperez.com", {
      headers: { "x-forwarded-for": "198.51.100.99, 10.0.0.1" },
    });
    expect(getClientIp(withForwarded)).toBe("198.51.100.99");

    const withoutHeaders = new Request("https://victorlperez.com");
    expect(getClientIp(withoutHeaders)).toBe("unknown");
  });
});

describe("checkInMemoryRateLimit", () => {
  afterEach(() => {
    resetInMemoryRateLimits();
  });

  it("enforces limits and produces matching rate-limit headers", () => {
    const first = checkInMemoryRateLimit("explore_geocode:ip:abc", 2, 60_000);
    const second = checkInMemoryRateLimit("explore_geocode:ip:abc", 2, 60_000);
    const third = checkInMemoryRateLimit("explore_geocode:ip:abc", 2, 60_000);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);

    const headers = buildRateLimitHeaders(third);
    expect(headers["X-RateLimit-Limit"]).toBe("2");
    expect(headers["X-RateLimit-Remaining"]).toBe("0");
    expect(Number(headers["X-RateLimit-Reset"])).toBeGreaterThan(0);
  });
});
