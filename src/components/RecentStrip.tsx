"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Loader2, Sparkles } from "lucide-react";
import type { Photo } from "@/lib/types";

export function RecentStrip() {
  const [photos, setPhotos] = useState<Photo[] | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/photos", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("failed"))))
      .then((data: { photos: Photo[] }) => {
        if (active) setPhotos(data.photos);
      })
      .catch(() => {
        if (active) setPhotos([]);
      });

    return () => {
      active = false;
    };
  }, []);

  if (photos === null) {
    return (
      <div className="mt-10 flex h-[7.5rem] items-center justify-center rounded-3xl bg-white/40">
        <Loader2 className="h-4 w-4 animate-spin text-gold" />
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div className="mt-10 rounded-3xl border border-dashed border-gold/40 bg-paper/60 px-6 py-5 text-center">
        <Sparkles className="mx-auto h-4 w-4 text-gold" />
        <p className="mt-2 font-display text-lg">Jadilah yang pertama</p>
        <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">
          Belum ada foto. Abadikan momen pertama untuk kami.
        </p>
      </div>
    );
  }

  return (
    <section className="mt-10">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[0.55rem] uppercase tracking-[0.32em] text-muted">
            Momen terbaru
          </p>
          <p className="mt-1 font-display text-xl text-ink">
            {photos.length} foto dari tamu
          </p>
        </div>
        <Link
          href="/gallery"
          className="flex items-center gap-1 pb-1 text-[0.7rem] font-medium text-gold"
        >
          Semua
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="no-scrollbar -mx-6 mt-4 flex gap-2.5 overflow-x-auto px-6 pb-1">
        {photos.slice(0, 10).map((photo) => (
          <Link
            key={photo.id}
            href="/gallery"
            className="relative h-[7.5rem] w-[5.6rem] shrink-0 overflow-hidden rounded-2xl bg-line"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5" />
          </Link>
        ))}
      </div>
    </section>
  );
}
