import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/config/site";
import { addPhoto, listPhotos } from "@/lib/photo-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = site.maxFileMb * 1024 * 1024;

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/heif": "heif",
};

function cleanText(value: FormDataEntryValue | null, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim().slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : null;
}

function parseDimension(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 20000) return null;
  return Math.round(parsed);
}

export async function GET() {
  try {
    const photos = await listPhotos();
    return NextResponse.json(
      { photos },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[GET /api/photos]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat foto." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Data upload tidak valid." }, { status: 400 });
  }

  const file = form.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "File foto tidak ditemukan." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `Ukuran foto maksimal ${site.maxFileMb} MB.` },
      { status: 413 },
    );
  }

  const ext = MIME_EXT[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Format foto tidak didukung. Gunakan JPG, PNG, atau WebP." },
      { status: 415 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const photo = await addPhoto({
      buffer,
      mimeType: file.type,
      ext,
      guestName: cleanText(form.get("guestName"), 60),
      caption: cleanText(form.get("caption"), 200),
      width: parseDimension(form.get("width")),
      height: parseDimension(form.get("height")),
    });

    return NextResponse.json({ photo }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/photos]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menyimpan foto." },
      { status: 500 },
    );
  }
}
