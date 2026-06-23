import { NextRequest, NextResponse } from "next/server";

/**
 * Proxy route to Google Apps Script backend.
 * Keeps the GAS web app URL server-side and avoids CORS issues entirely.
 *
 * Accepts: POST { action: string, ...params }
 * Returns: the JSON response from Google Apps Script
 */

const GAS_URL =
  process.env.NEXT_PUBLIC_GAS_URL ||
  process.env.GAS_URL ||
  "https://script.google.com/macros/s/AKfycbzn2Z9CWJHczeoQcSgSru-MD6f3aWv0cBpZIIdDG2xa0VVWkFDeW-n4ETQfRX1FcA33OA/exec";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    // Forward to Google Apps Script using text/plain to avoid CORS preflight
    // (handled correctly by Node's fetch which follows the 302 redirect)
    const res = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      redirect: "follow",
      cache: "no-store",
    });

    const text = await res.text();

    try {
      const json = JSON.parse(text);
      return NextResponse.json(json, { status: 200 });
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid response from backend", raw: text.slice(0, 500) },
        { status: 502 }
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown proxy error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = new URLSearchParams();
    searchParams.forEach((value, key) => params.append(key, value));

    const url = `${GAS_URL}?${params.toString()}`;
    const res = await fetch(url, { redirect: "follow", cache: "no-store" });
    const text = await res.text();

    try {
      const json = JSON.parse(text);
      return NextResponse.json(json, { status: 200 });
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid response from backend", raw: text.slice(0, 500) },
        { status: 502 }
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown proxy error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
