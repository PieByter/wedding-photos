import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

export async function POST(request: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;

  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD belum diatur di environment." },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-admin-password") ?? "";

  if (!safeEqual(provided, expected)) {
    return NextResponse.json({ error: "Password salah." }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
