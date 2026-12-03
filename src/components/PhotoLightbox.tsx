"use client";

import { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Download, Loader2, X } from "lucide-react";
import { formatDateTime, guestLabel } from "@/lib/format";
import type { Photo } from "@/lib/types";

type Props = {
  photos: Photo[];
  activeId: string;
  onClose: () => void;
  onNavigate: (id: string) => void;
};

export default function PhotoLightbox({ photos, activeId, onClose, onNavigate }: Props) {
  const index = photos.findIndex((photo) => photo.id === activeId);
  const photo = photos[index];
  const touchStart = useRef<number | null>(null);

  const go = useCallback(
    (delta: number) => {
      if (photos.length < 2) return;
      const next = (index + delta + photos.length) % photos.length;
      onNavigate(photos[next].id);
    },
    [index, photos, onNavigate],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };

    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [go, onClose]);

  if (!photo) return null;

  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex flex-col bg-[#141110] text-cream"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStart.current;
        if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1);
        touchStart.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-cream transition active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="text-[0.68rem] tabular-nums text-cream/60">
          {index + 1} / {photos.length}
        </p>

        <a
          href={photo.url}
          target="_blank"
          rel="noreferrer"
          download
          aria-label="Simpan foto"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-cream transition active:scale-95"
        >
          <Download className="h-[1.05rem] w-[1.05rem]" />
        </a>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2">
        {photo.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt={photo.caption ?? `Foto oleh ${guestLabel(photo.guestName)}`}
            className="max-h-full max-w-full select-none object-contain"
          />
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-cream/50" />
        )}

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Foto sebelumnya"
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-cream/90 backdrop-blur transition active:scale-95 sm:left-4"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Foto berikutnya"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-cream/90 backdrop-blur transition active:scale-95 sm:right-4"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      <div className="px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-4 text-center">
        <p className="font-display text-xl text-cream">
          {guestLabel(photo.guestName)}
        </p>
        {photo.caption && (
          <p className="mx-auto mt-1 max-w-md text-[0.82rem] leading-relaxed text-cream/70">
            {photo.caption}
          </p>
        )}
        <p className="mt-1.5 text-[0.6rem] uppercase tracking-[0.22em] text-cream/40">
          {formatDateTime(photo.createdAt)}
        </p>
      </div>
    </div>
  );
}
