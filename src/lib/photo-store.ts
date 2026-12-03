import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isSupabaseConfigured } from "./env";
import type { Photo } from "./types";

const BUCKET = "wedding-photos";

export type NewPhotoInput = {
  buffer: Buffer;
  mimeType: string;
  ext: string;
  guestName: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
};

type PhotoRow = {
  id: string;
  storage_path: string;
  guest_name: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
  created_at: string;
};

type LocalRow = {
  id: string;
  filename: string;
  mimeType: string;
  guestName: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
  createdAt: string;
};

const dataDir = path.join(process.cwd(), ".data");
const photoDir = path.join(dataDir, "photos");
const indexFile = path.join(dataDir, "photos.json");

let supabaseClient: SupabaseClient | null = null;

function supabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di file .env.local.",
    );
  }
  if (!supabaseClient) {
    supabaseClient = createClient(
      process.env.SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return supabaseClient;
}

function assertLocalWritable() {
  if (process.env.VERCEL) {
    throw new Error(
      "Supabase belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di Environment Variables Vercel.",
    );
  }
}

/* -------------------------------------------------------------------------- */
/*                                   Local                                    */
/* -------------------------------------------------------------------------- */

let localLock: Promise<unknown> = Promise.resolve();

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = localLock.then(fn, fn);
  localLock = run.catch(() => undefined);
  return run;
}

async function readIndex(): Promise<LocalRow[]> {
  try {
    const raw = await fs.readFile(indexFile, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalRow[]) : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeIndex(rows: LocalRow[]) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(indexFile, JSON.stringify(rows, null, 2), "utf8");
}

function localToPhoto(row: LocalRow): Photo {
  return {
    id: row.id,
    url: `/api/photos/${row.id}/file`,
    guestName: row.guestName,
    caption: row.caption,
    width: row.width,
    height: row.height,
    createdAt: row.createdAt,
  };
}

/* -------------------------------------------------------------------------- */
/*                                  Supabase                                  */
/* -------------------------------------------------------------------------- */

function rowToPhoto(row: PhotoRow): Photo {
  const { data } = supabase().storage.from(BUCKET).getPublicUrl(row.storage_path);
  return {
    id: row.id,
    url: data.publicUrl,
    guestName: row.guest_name,
    caption: row.caption,
    width: row.width,
    height: row.height,
    createdAt: row.created_at,
  };
}

/* -------------------------------------------------------------------------- */
/*                                Public API                                  */
/* -------------------------------------------------------------------------- */

export async function listPhotos(): Promise<Photo[]> {
  if (!isSupabaseConfigured()) {
    const rows = await readIndex();
    return rows
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(localToPhoto);
  }

  const client = supabase();
  const photos: Photo[] = [];
  const pageSize = 1000;

  for (let from = 0; from < 5000; from += pageSize) {
    const { data, error } = await client
      .from("photos")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(`Gagal memuat foto: ${error.message}`);

    const rows = (data ?? []) as PhotoRow[];
    photos.push(...rows.map(rowToPhoto));
    if (rows.length < pageSize) break;
  }

  return photos;
}

export async function addPhoto(input: NewPhotoInput): Promise<Photo> {
  const id = randomUUID();

  if (!isSupabaseConfigured()) {
    assertLocalWritable();
    return withLocalLock(async () => {
      await fs.mkdir(photoDir, { recursive: true });
      const filename = `${id}.${input.ext}`;
      await fs.writeFile(path.join(photoDir, filename), input.buffer);

      const row: LocalRow = {
        id,
        filename,
        mimeType: input.mimeType,
        guestName: input.guestName,
        caption: input.caption,
        width: input.width,
        height: input.height,
        createdAt: new Date().toISOString(),
      };

      const rows = await readIndex();
      rows.unshift(row);
      await writeIndex(rows);
      return localToPhoto(row);
    });
  }

  const client = supabase();
  const storagePath = `${id}.${input.ext}`;

  const { error: uploadError } = await client.storage
    .from(BUCKET)
    .upload(storagePath, input.buffer, {
      contentType: input.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) throw new Error(`Gagal mengunggah foto: ${uploadError.message}`);

  const { data, error } = await client
    .from("photos")
    .insert({
      id,
      storage_path: storagePath,
      guest_name: input.guestName,
      caption: input.caption,
      width: input.width,
      height: input.height,
    })
    .select("*")
    .single();

  if (error) {
    await client.storage.from(BUCKET).remove([storagePath]);
    throw new Error(`Gagal menyimpan data foto: ${error.message}`);
  }

  return rowToPhoto(data as PhotoRow);
}

export async function deletePhoto(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    assertLocalWritable();
    await withLocalLock(async () => {
      const rows = await readIndex();
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error("Foto tidak ditemukan.");
      await fs.unlink(path.join(photoDir, row.filename)).catch(() => undefined);
      await writeIndex(rows.filter((item) => item.id !== id));
    });
    return;
  }

  const client = supabase();
  const { data, error } = await client
    .from("photos")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Gagal mencari foto: ${error.message}`);
  if (!data) throw new Error("Foto tidak ditemukan.");

  const { error: storageError } = await client.storage
    .from(BUCKET)
    .remove([(data as { storage_path: string }).storage_path]);

  if (storageError) {
    throw new Error(`Gagal menghapus file foto: ${storageError.message}`);
  }

  const { error: deleteError } = await client.from("photos").delete().eq("id", id);
  if (deleteError) throw new Error(`Gagal menghapus data foto: ${deleteError.message}`);
}

export async function getLocalPhotoFile(
  id: string,
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const rows = await readIndex();
  const row = rows.find((item) => item.id === id);
  if (!row) return null;

  try {
    const buffer = await fs.readFile(path.join(photoDir, row.filename));
    return { buffer, mimeType: row.mimeType };
  } catch {
    return null;
  }
}
