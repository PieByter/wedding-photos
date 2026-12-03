import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { deletePhoto } from "@/lib/photo-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const expected = process.env.ADMIN_PASSWORD;

  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD belum diatur di environment." },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-admin-password") ?? "";
  if (!safeEqual(provided, expected)) {
    return NextResponse.json({ error: "Password admin salah." }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    await deletePhoto(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/photos/:id]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menghapus foto." },
      { status: 500 },
    );
  }
}
