"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Images,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { site } from "@/config/site";
import { guestLabel } from "@/lib/format";
import type { Photo } from "@/lib/types";
import PhotoLightbox from "./PhotoLightbox";

const POLL_INTERVAL = 20000;
const NAME_KEY = "wedding-guest-name";

const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper/80 text-ink-soft transition active:scale-95";

export default function Gallery() {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [myName, setMyName] = useState("");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    setMyName(window.localStorage.getItem(NAME_KEY) ?? "");
  }, []);

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);

    try {
      const res = await fetch("/api/photos", { cache: "no-store" });
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as { photos: Photo[] };
      setPhotos(data.photos);
      setError("");
    } catch {
      setError("Gagal memuat galeri. Periksa koneksi lalu coba lagi.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_INTERVAL);

    const onVisibility = () => {
      if (document.visibilityState === "visible") void load();
    };

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load]);

  const uniqueGuests = useMemo(() => {
    const names = new Set(
      (photos ?? [])
        .map((photo) => photo.guestName?.trim().toLowerCase())
        .filter((value): value is string => Boolean(value)),
    );
    return names.size;
  }, [photos]);

  const filtered = useMemo(() => {
    if (!photos) return [];
    if (filter === "mine" && myName.trim()) {
      const needle = myName.trim().toLowerCase();
      return photos.filter(
        (photo) => photo.guestName?.trim().toLowerCase() === needle,
      );
    }
    return photos;
  }, [filter, myName, photos]);

  useEffect(() => {
    if (activeId && !filtered.some((photo) => photo.id === activeId)) {
      setActiveId(null);
    }
  }, [activeId, filtered]);

  const showFilter = Boolean(myName.trim()) && (photos?.length ?? 0) > 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-32 pt-5">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Kembali ke halaman utama" className={iconButtonClass}>
          <ArrowLeft className="h-[1.05rem] w-[1.05rem]" />
        </Link>
        <div className="text-center">
          <p className="text-[0.52rem] uppercase tracking-[0.34em] text-gold">
            {site.monogram}
          </p>
          <h1 className="font-display text-xl leading-tight text-ink">
            {site.galleryTitle}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void load(true)}
          aria-label="Muat ulang galeri"
          className={iconButtonClass}
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
        </button>
      </header>

      <section className="animate-rise mt-9 text-center">
        <p className="text-[0.55rem] uppercase tracking-[0.38em] text-muted">
          Wedding Gallery
        </p>
        <h2 className="mt-3 font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink">
          {site.bride} <span className="font-light text-gold">&</span> {site.groom}
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-[0.8rem] leading-relaxed text-muted">
          {site.gallerySubtitle}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[0.68rem] text-muted">
          <span className="rounded-full border border-line bg-paper px-3 py-1.5">
            {photos === null
              ? "Memuat…"
              : filter === "mine"
                ? `${filtered.length} foto kamu`
                : `${photos.length} foto`}
          </span>
          {uniqueGuests > 0 && (
            <span className="rounded-full border border-line bg-paper px-3 py-1.5">
              {uniqueGuests} tamu
            </span>
          )}
          <span className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-sage">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
            live
          </span>
        </div>
      </section>

      {showFilter && (
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full px-4 py-2 text-[0.7rem] font-medium transition ${
              filter === "all"
                ? "bg-ink text-cream"
                : "border border-line bg-paper text-ink-soft"
            }`}
          >
            Semua foto
          </button>
          <button
            type="button"
            onClick={() => setFilter("mine")}
            className={`rounded-full px-4 py-2 text-[0.7rem] font-medium transition ${
              filter === "mine"
                ? "bg-ink text-cream"
                : "border border-line bg-paper text-ink-soft"
            }`}
          >
            Foto saya
          </button>
        </div>
      )}

      {error && (
        <div className="mt-6 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.72rem] leading-relaxed text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {photos === null && (
        <div className="mt-8 columns-2 gap-3 sm:columns-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="mb-3 break-inside-avoid animate-pulse rounded-2xl bg-line/60"
              style={{ aspectRatio: index % 3 === 0 ? "3 / 4" : "4 / 3" }}
            />
          ))}
        </div>
      )}

      {photos !== null && filtered.length === 0 && (
        <div className="mt-12 flex flex-col items-center rounded-[2rem] border border-dashed border-gold/40 bg-paper/60 px-6 py-12 text-center">
          <Sparkles className="h-5 w-5 text-gold" />
          <p className="mt-3 font-display text-2xl text-ink">
            {filter === "mine" ? "Belum ada foto kamu" : "Belum ada foto"}
          </p>
          <p className="mt-2 max-w-[16rem] text-[0.78rem] leading-relaxed text-muted">
            {filter === "mine"
              ? "Foto yang kamu unggah dengan namamu akan muncul di sini."
              : "Jadilah tamu pertama yang mengabadikan momen untuk kami."}
          </p>
          <Link
            href="/camera"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[0.8rem] font-medium text-cream"
          >
            <Camera className="h-4 w-4" />
            Ambil foto
          </Link>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="mt-8 columns-2 gap-3 sm:columns-3">
          {filtered.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActiveId(photo.id)}
              className="group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-line text-left"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={photo.caption ?? `Foto oleh ${guestLabel(photo.guestName)}`}
                loading="lazy"
                className="w-full object-cover transition duration-500 group-hover:scale-[1.015]"
                style={{
                  aspectRatio:
                    photo.width && photo.height
                      ? `${photo.width} / ${photo.height}`
                      : "4 / 5",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent px-2.5 pb-2 pt-8">
                <p className="truncate text-[0.62rem] font-medium text-white/90">
                  {guestLabel(photo.guestName)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="mt-8 flex items-center justify-center gap-2 text-[0.62rem] text-muted">
        <Images className="h-3 w-3" />
        Galeri diperbarui otomatis setiap 20 detik
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 no-print">
        <div className="mx-auto max-w-3xl bg-gradient-to-t from-cream via-cream/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
          <Link
            href="/camera"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-cream shadow-[0_18px_40px_-20px_rgba(42,37,32,0.9)] transition active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" />
            Ambil Foto
          </Link>
        </div>
      </div>

      {activeId && (
        <PhotoLightbox
          photos={filtered}
          activeId={activeId}
          onClose={() => setActiveId(null)}
          onNavigate={setActiveId}
        />
      )}
    </div>
  );
}
