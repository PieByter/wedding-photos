import type { Photo } from "./types";

export type UploadMeta = {
  guestName: string;
  caption: string;
  width: number;
  height: number;
};

export async function uploadPhoto(blob: Blob, meta: UploadMeta): Promise<Photo> {
  const form = new FormData();
  form.append("file", blob, "foto.jpg");
  form.append("guestName", meta.guestName);
  form.append("caption", meta.caption);
  form.append("width", String(meta.width));
  form.append("height", String(meta.height));

  const res = await fetch("/api/photos", { method: "POST", body: form });
  const data = (await res.json().catch(() => null)) as
    | { photo?: Photo; error?: string }
    | null;

  if (!res.ok || !data?.photo) {
    if (res.status === 413) {
      throw new Error("Fotonya terlalu besar untuk server. Coba pilih foto lain.");
    }
    throw new Error(data?.error ?? "Gagal mengunggah foto. Coba lagi, ya.");
  }

  return data.photo;
}

export async function uploadPhotoWithRetry(
  blob: Blob,
  meta: UploadMeta,
  attempts = 3,
): Promise<Photo> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await uploadPhoto(blob, meta);
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gagal mengunggah foto. Coba lagi, ya.");
}
