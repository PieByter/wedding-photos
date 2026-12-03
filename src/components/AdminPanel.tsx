"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Lock,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatDateTime, guestLabel } from "@/lib/format";
import type { Photo } from "@/lib/types";

const inputClass =
  "w-full rounded-2xl border border-line bg-paper px-4 py-3.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-gold/60 focus:ring-4 focus:ring-gold/10";

export default function AdminPanel() {
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("wedding-admin-password");
    if (saved) setPassword(saved);
  }, []);

  async function unlock(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "x-admin-password": password },
      });

      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!res.ok) {
        setError(data?.error ?? "Password salah.");
        return;
      }

      sessionStorage.setItem("wedding-admin-password", password);
      setUnlocked(true);
      await loadPhotos(false);
    } finally {
      setBusy(false);
    }
  }

  async function loadPhotos(showSpinner = true) {
    if (showSpinner) setBusy(true);
    setError("");

    try {
      const res = await fetch("/api/photos", { cache: "no-store" });
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as { photos: Photo[] };
      setPhotos(data.photos);
    } catch {
      setError("Gagal memuat daftar foto.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(photo: Photo) {
    if (!window.confirm("Hapus foto ini? Tindakan ini tidak bisa dibatalkan.")) {
      return;
    }

    setBusyId(photo.id);
    setError("");

    try {
      const res = await fetch(`/api/photos/${photo.id}`, {
        method: "DELETE",
        headers: { "x-admin-password": password },
      });

      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!res.ok) {
        setError(data?.error ?? "Gagal menghapus foto.");
        return;
      }

      setPhotos((prev) => prev?.filter((item) => item.id !== photo.id) ?? null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-5">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          aria-label="Kembali"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper/80 text-ink-soft"
        >
          <ArrowLeft className="h-[1.05rem] w-[1.05rem]" />
        </Link>
        <div className="text-center">
          <p className="text-[0.52rem] uppercase tracking-[0.34em] text-gold">
            Mode Mempelai
          </p>
          <h1 className="font-display text-xl leading-tight text-ink">Admin Galeri</h1>
        </div>
        <div className="h-10 w-10" />
      </header>

      {!unlocked ? (
        <form
          onSubmit={(event) => void unlock(event)}
          className="mx-auto mt-12 max-w-sm rounded-[2rem] border border-line bg-paper/80 p-6 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-4 font-display text-2xl text-ink">Masukkan password</p>
          <p className="mt-1 text-[0.72rem] leading-relaxed text-muted">
            Password diatur lewat environment variable <code>ADMIN_PASSWORD</code>.
          </p>

          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password admin"
            className={`${inputClass} mt-5 text-center`}
            autoComplete="current-password"
          />

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2.5 text-left text-[0.7rem] leading-relaxed text-red-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !password}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-cream transition disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Buka admin
          </button>
        </form>
      ) : (
        <div className="mt-7">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.75rem] text-muted">
              {photos === null ? "Memuat…" : `${photos.length} foto di galeri`}
            </p>
            <button
              type="button"
              onClick={() => void loadPhotos()}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[0.68rem] text-ink-soft disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} />
              Muat ulang
            </button>
          </div>

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.72rem] leading-relaxed text-red-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {photos !== null && photos.length === 0 && (
            <p className="mt-10 text-center text-sm text-muted">Belum ada foto.</p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos?.map((photo) => (
              <div
                key={photo.id}
                className="relative overflow-hidden rounded-2xl border border-line bg-paper"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                <div className="p-2.5">
                  <p className="truncate text-[0.68rem] font-medium text-ink">
                    {guestLabel(photo.guestName)}
                  </p>
                  <p className="mt-0.5 truncate text-[0.58rem] text-muted">
                    {formatDateTime(photo.createdAt)}
                  </p>
                  <button
                    type="button"
                    onClick={() => void remove(photo)}
                    disabled={busyId === photo.id}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 py-1.5 text-[0.62rem] font-medium text-red-700 transition disabled:opacity-50"
                  >
                    {busyId === photo.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Trash2 className="h-3 w-3" />
                    )}
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
