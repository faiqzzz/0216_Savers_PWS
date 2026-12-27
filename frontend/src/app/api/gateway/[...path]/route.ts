import { NextRequest, NextResponse } from "next/server";

const BACKEND_BASE_URL = (process.env.BACKEND_API_URL || "http://localhost:4000").replace(/\/+$/, "");

async function proxyToBackend(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join("/");
  const search = request.nextUrl.search || "";
  const targetUrl = `${BACKEND_BASE_URL}/api/${targetPath}${search}`;

  const forwardHeaders = new Headers();
  const auth = request.headers.get("authorization");
  const contentType = request.headers.get("content-type");
  const forwardedFor = request.headers.get("x-forwarded-for");
  const gatewayProxy = request.headers.get("x-gateway-proxy");
  const gatewaySecret = request.headers.get("x-gateway-secret");

  if (auth) forwardHeaders.set("authorization", auth);
  if (contentType) forwardHeaders.set("content-type", contentType);
  if (forwardedFor) forwardHeaders.set("x-forwarded-for", forwardedFor);
  if (gatewayProxy) forwardHeaders.set("x-gateway-proxy", gatewayProxy);
  if (gatewaySecret) forwardHeaders.set("x-gateway-secret", gatewaySecret);

  const init: RequestInit = {
    method: request.method,
    headers: forwardHeaders,
    cache: "no-store",
  };

  if (!["GET", "HEAD"].includes(request.method)) {
    const bodyBuffer = await request.arrayBuffer();
    if (bodyBuffer.byteLength > 0) {
      init.body = bodyBuffer;
    }
  }

  try {
    const upstream = await fetch(targetUrl, init);
    const responseBody = await upstream.text();

    const responseHeaders = new Headers();
    responseHeaders.set(
      "content-type",
      upstream.headers.get("content-type") || "application/json; charset=utf-8"
    );
    responseHeaders.set("x-gateway-upstream", targetUrl);

    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) {
      responseHeaders.set("retry-after", retryAfter);
    }

    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        code: "GATEWAY_UPSTREAM_UNAVAILABLE",
        message:
          "Gateway tidak dapat terhubung ke Backend Savers. Pastikan layanan Express/VPS sedang aktif.",
        detail: error instanceof Error ? error.message : "Unknown upstream error",
      },
      { status: 502 }
    );
  }
}

export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PUT = proxyToBackend;
export const PATCH = proxyToBackend;
export const DELETE = proxyToBackend;
