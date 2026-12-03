import { NextResponse } from "next/server";
import { getLocalPhotoFile } from "@/lib/photo-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const file = await getLocalPhotoFile(id);

  if (!file) {
    return new NextResponse("Foto tidak ditemukan.", { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.buffer) as unknown as BodyInit, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.buffer.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
