import Link from "next/link";
import { Camera, Images } from "lucide-react";
import { RecentStrip } from "@/components/RecentStrip";
import { site } from "@/config/site";

export default function HomePage() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-32 h-80 w-80 rounded-full bg-blush/70 blur-3xl" />
        <div className="absolute -right-28 top-1/3 h-80 w-80 rounded-full bg-gold-soft/60 blur-3xl" />
        <div className="absolute -bottom-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-sage/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-8 pt-12">
        <header className="animate-rise flex flex-col items-center text-center">
          <p className="text-[0.62rem] uppercase tracking-[0.42em] text-muted">
            {site.eventTitle}
          </p>

          <div className="mt-6 flex h-20 w-20 items-center justify-center rounded-full border border-gold/40">
            <div className="flex h-[4.25rem] w-[4.25rem] items-center justify-center rounded-full border border-gold/20">
              <span className="font-display text-[1.55rem] tracking-wide text-gold">
                {site.monogram}
              </span>
            </div>
          </div>

          <h1 className="mt-7 font-display text-[3.5rem] leading-[0.92] tracking-tight text-ink">
            {site.bride}
            <span className="mx-2 font-light text-gold">&</span>
            {site.groom}
          </h1>

          <div className="mt-7 flex items-center gap-3 text-[0.66rem] uppercase tracking-[0.32em] text-ink-soft">
            <span className="h-px w-9 bg-gold/50" />
            {site.dateShort}
            <span className="h-px w-9 bg-gold/50" />
          </div>
          <p className="mt-2.5 text-xs text-muted">
            {site.venue} · {site.city}
          </p>
        </header>

        <p
          className="animate-rise mx-auto mt-8 max-w-[19rem] text-center text-[0.8rem] leading-relaxed text-ink-soft/80"
          style={{ animationDelay: "120ms" }}
        >
          {site.tagline}
        </p>

        <div
          className="animate-rise mt-8 space-y-3"
          style={{ animationDelay: "220ms" }}
        >
          <Link
            href="/camera"
            className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-ink text-sm font-medium tracking-wide text-cream shadow-[0_18px_40px_-24px_rgba(42,37,32,0.9)] transition duration-300 hover:bg-ink-soft active:scale-[0.98]"
          >
            <Camera className="h-[1.15rem] w-[1.15rem]" />
            Ambil Foto
          </Link>
          <Link
            href="/gallery"
            className="flex h-14 items-center justify-center gap-2.5 rounded-full border border-ink/10 bg-paper/70 text-sm font-medium tracking-wide text-ink-soft backdrop-blur transition duration-300 hover:border-gold/40 hover:text-ink active:scale-[0.98]"
          >
            <Images className="h-[1.15rem] w-[1.15rem]" />
            Lihat Galeri
          </Link>
        </div>

        <RecentStrip />

        <footer className="mt-auto pt-10 text-center">
          <div className="mx-auto h-px w-10 bg-line" />
          <p className="mt-4 text-[0.58rem] uppercase tracking-[0.3em] text-muted">
            Guest Photo Diary
          </p>
        </footer>
      </div>
    </main>
  );
}
