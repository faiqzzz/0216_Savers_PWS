import { NextRequest, NextResponse } from "next/server";

/**
 * UCP 2 CPMK 4 — Vercel Middleware Gateway:
 * 1. Rate Limiting per IP pada jalur /api/gateway/*
 * 2. Validasi header Authorization: Bearer <JWT> untuk seluruh endpoint terproteksi
 * 3. Routing & forwarding header terverifikasi ke proxy route /api/gateway/[...path] -> Backend VPS
 */

const PUBLIC_GATEWAY_PATHS = new Set([
  "/api/gateway/health",
  "/api/gateway/auth/register",
  "/api/gateway/auth/login",
  "/api/gateway/auth/refresh",
  "/api/gateway/auth/logout",
]);

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

const MAX_REQUESTS = Number(process.env.GATEWAY_RATE_LIMIT_MAX || 60);
const WINDOW_MS = Number(process.env.GATEWAY_RATE_LIMIT_WINDOW_SEC || 60) * 1000;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/api/gateway")) {
    return NextResponse.next();
  }

  // 1. Gateway Rate Limiting (Fixed Window per IP dengan pembersihan otomatis entri kedaluwarsa)
  const ip =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const now = Date.now();

  if (rateLimitStore.size > 1000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (now >= v.resetAt) rateLimitStore.delete(k);
    }
  }

  let record = rateLimitStore.get(ip);

  if (!record || now >= record.resetAt) {
    record = { count: 0, resetAt: now + WINDOW_MS };
    rateLimitStore.set(ip, record);
  }

  record.count += 1;
  const remaining = Math.max(0, MAX_REQUESTS - record.count);
  const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));

  if (record.count > MAX_REQUESTS) {
    return NextResponse.json(
      {
        success: false,
        code: "GATEWAY_RATE_LIMIT_EXCEEDED",
        message: `Batas permintaan Gateway terlampaui. Coba lagi dalam ${retryAfterSec} detik.`,
        retryAfterSeconds: retryAfterSec,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "X-Gateway": "savers-vercel-middleware",
          "X-Gateway-RateLimit-Limit": String(MAX_REQUESTS),
          "X-Gateway-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // 2. Validasi Authorization Header di level Gateway untuk endpoint terproteksi
  if (!PUBLIC_GATEWAY_PATHS.has(pathname)) {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ") || authHeader.slice(7).trim().length < 20) {
      return NextResponse.json(
        {
          success: false,
          code: "GATEWAY_AUTH_REQUIRED",
          message:
            "Gateway menolak permintaan: header Authorization Bearer JWT tidak valid atau tidak ditemukan.",
        },
        {
          status: 401,
          headers: {
            "X-Gateway": "savers-vercel-middleware",
          },
        }
      );
    }
  }

  // 3. Teruskan request ke Proxy Route Handler dengan header penanda gateway
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-gateway-proxy", "savers-vercel-middleware");
  if (process.env.GATEWAY_SECRET) {
    requestHeaders.set("x-gateway-secret", process.env.GATEWAY_SECRET);
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("X-Gateway", "savers-vercel-middleware");
  response.headers.set("X-Gateway-RateLimit-Limit", String(MAX_REQUESTS));
  response.headers.set("X-Gateway-RateLimit-Remaining", String(remaining));

  return response;
}

export const config = {
  matcher: ["/api/gateway/:path*"],
};
