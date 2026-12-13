import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL;

function buildUpstreamHeaders(req: NextRequest): HeadersInit {
  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    if (key !== "host" && key !== "content-length") {
      headers[key] = value;
    }
  });
  return headers;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const path = searchParams.get("path");
  if (!path) {
    return NextResponse.json({ error: "Missing path" }, { status: 400 });
  }

  if (!BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend not configured" },
      { status: 500 },
    );
  }
  const res = await fetch(
    `${BACKEND_URL}/api/uploads/images/content?path=${encodeURIComponent(path)}`,
    {
      method: "GET",
      credentials: "include",
      redirect: "manual",
      headers: buildUpstreamHeaders(req),
    },
  );

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (
      key !== "connection" &&
      key !== "keep-alive" &&
      key !== "proxy-authenticate" &&
      key !== "proxy-authorization" &&
      key !== "te" &&
      key !== "transfer-encoding" &&
      key !== "upgrade" &&
      key !== "content-encoding" &&
      key !== "content-length" &&
      key !== "set-cookie"
    ) {
      responseHeaders.set(key, value);
    }
  });
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }

  const body = upstream.body ? await upstream.arrayBuffer() : null;
  return new NextResponse(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
