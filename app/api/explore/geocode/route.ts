import { NextRequest, NextResponse } from "next/server";

import { geocodePlace } from "@/lib/mapbox/geocode";
import { getServerMapboxToken } from "@/lib/mapbox/env";
import { buildRateLimitHeaders, checkRateLimit, getClientIp, hashRateLimitIdentifier } from "@/lib/rate-limit";

const GEOCODE_RATE_LIMIT_SCOPE = "explore_geocode";
const GEOCODE_HOURLY_LIMIT = 30;
const HOUR_SECONDS = 60 * 60;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return NextResponse.json({ error: "Missing search query." }, { status: 400 });
  }

  if (query.length > 120) {
    return NextResponse.json({ error: "Search query is too long." }, { status: 400 });
  }

  const token = getServerMapboxToken();

  if (!token) {
    return NextResponse.json({ error: "Geocoding is not configured." }, { status: 503 });
  }

  const ipHash = hashRateLimitIdentifier(getClientIp(request), "zuna-geocode");
  const rateLimit = await checkRateLimit({
    key: `ip:${ipHash}`,
    scope: GEOCODE_RATE_LIMIT_SCOPE,
    limit: GEOCODE_HOURLY_LIMIT,
    windowSeconds: HOUR_SECONDS,
  });
  const rateLimitHeaders = buildRateLimitHeaders(rateLimit);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many location searches. Please try again shortly." },
      { status: 429, headers: rateLimitHeaders },
    );
  }

  try {
    const result = await geocodePlace(query, token);

    if (!result) {
      return NextResponse.json({ result: null, message: "No matching places found." }, { headers: rateLimitHeaders });
    }

    return NextResponse.json({ result }, { headers: rateLimitHeaders });
  } catch {
    return NextResponse.json({ error: "Failed to geocode place." }, { status: 502 });
  }
}
