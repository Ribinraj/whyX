const DEFAULT_INTERNAL_API_URL = "http://127.0.0.1:4000/api/v1";
const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "authorization",
  "content-type",
  "idempotency-key",
  "x-cart-token",
  "x-request-id",
] as const;
const FORWARDED_RESPONSE_HEADERS = [
  "cache-control",
  "content-disposition",
  "content-type",
  "etag",
  "last-modified",
  "retry-after",
  "x-request-id",
] as const;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

function internalApiBase(): URL {
  const configured = process.env.WHYX_API_INTERNAL_URL?.trim() || DEFAULT_INTERNAL_API_URL;
  const parsed = new URL(configured.endsWith("/") ? configured : `${configured}/`);
  if (!(["http:", "https:"] as string[]).includes(parsed.protocol)) {
    throw new Error("WHYX_API_INTERNAL_URL must use HTTP or HTTPS.");
  }
  return parsed;
}

function copyHeaders(source: Headers, names: readonly string[]): Headers {
  const target = new Headers();
  for (const name of names) {
    const value = source.get(name);
    if (value) target.set(name, value);
  }
  return target;
}

async function proxy(request: Request, context: RouteContext): Promise<Response> {
  try {
    const { path } = await context.params;
    if (!path.length || path.some((segment) => segment === "." || segment === "..")) {
      return Response.json(
        {
          success: false,
          error: { code: "INVALID_API_PATH", message: "The requested API path is invalid.", details: null },
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const upstreamPath = path.map((segment) => encodeURIComponent(segment)).join("/");
    const upstream = new URL(upstreamPath, internalApiBase());
    upstream.search = new URL(request.url).search;

    const body = request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.arrayBuffer();
    const response = await fetch(upstream, {
      method: request.method,
      headers: copyHeaders(request.headers, FORWARDED_REQUEST_HEADERS),
      body: body?.byteLength ? body : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: copyHeaders(response.headers, FORWARDED_RESPONSE_HEADERS),
    });
  } catch {
    return Response.json(
      {
        success: false,
        error: {
          code: "API_UNAVAILABLE",
          message: "WhyX services are temporarily unavailable. Please try again.",
          details: null,
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
