import { NextRequest, NextResponse } from "next/server";

/**
 * Same-origin API proxy.
 *
 * The frontend (src/lib/api.ts) calls relative /api/proxy/* paths so the real
 * backend origin and concrete endpoint paths never ship to the browser bundle
 * or source maps. This route handler forwards the request to the server-only
 * BACKEND_URL, passing the Authorization bearer token and other headers along.
 *
 * Routes are ownership/auth-gated by the backend itself; this proxy adds no
 * additional access control beyond what the backend enforces.
 */

const BACKEND_URL = process.env.BACKEND_URL;

async function forward(req: NextRequest, path: string) {
  if (!BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend not configured" },
      { status: 500 },
    );
  }

  // Use redirect: "manual" so presigned-image 302s (e.g. /content) pass
  // their Location header through to the client instead of being followed.
  const upstream = await fetch(`${BACKEND_URL}/${path}`, {
    method: req.method,
    headers: buildUpstreamHeaders(req),
    body: req.body ? req.body : undefined,
    redirect: "manual",
  });

  const responseHeaders: Record<string, string> = {};
  upstream.headers.forEach((value, key) => {
    // NextResponse handles content-length/transfer-encoding; strip hop-by-hop.
    if (
      key !== "connection" &&
      key !== "keep-alive" &&
      key !== "proxy-authenticate" &&
      key !== "proxy-authorization" &&
      key !== "te" &&
      key !== "transfer-encoding" &&
      key !== "upgrade"
    ) {
      responseHeaders[key] = value;
    }
  });

  const body = upstream.body ? await upstream.arrayBuffer() : null;
  return new NextResponse(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

function buildUpstreamHeaders(req: NextRequest): HeadersInit {
  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    if (key !== "host" && key !== "content-length") {
      headers[key] = value;
    }
  });
  return headers;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
export async function HEAD(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
export async function OPTIONS(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  return forward(req, (await params).path.join("/"));
}
