"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Images,
  Loader2,
  Lock,
  Printer,
} from "lucide-react";
import { site } from "@/config/site";

type QrCardProps = {
  title: string;
  subtitle: string;
  description: string;
  url: string;
  image: string;
  copied: boolean;
  onCopy: () => void;
  icon: ReactNode;
};

const cardClass =
  "print-card flex flex-col rounded-[2rem] border border-line bg-paper p-5 text-center shadow-[0_24px_60px_-40px_rgba(42,37,32,0.5)]";

export default function QrStudio() {
  const [base, setBase] = useState("");
  const [codes, setCodes] = useState({ camera: "", gallery: "" });
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setBase(window.location.origin);
  }, []);

  const cleanBase = useMemo(() => base.trim().replace(/\/+$/, ""), [base]);
  const cameraUrl = cleanBase ? `${cleanBase}/camera` : "";
  const galleryUrl = cleanBase ? `${cleanBase}/gallery` : "";

  useEffect(() => {
    if (!cameraUrl || !galleryUrl) return;

    let active = true;

    Promise.all([
      QRCode.toDataURL(cameraUrl, {
        width: 720,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#2a2520", light: "#ffffff" },
      }),
      QRCode.toDataURL(galleryUrl, {
        width: 720,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#2a2520", light: "#ffffff" },
      }),
    ])
      .then(([camera, gallery]) => {
        if (active) setCodes({ camera, gallery });
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [cameraUrl, galleryUrl]);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      // Clipboard bisa diblokir di browser tertentu.
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-5">
      <header className="no-print flex items-center justify-between">
        <Link
          href="/"
          aria-label="Kembali"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper/80 text-ink-soft"
        >
          <ArrowLeft className="h-[1.05rem] w-[1.05rem]" />
        </Link>
        <div className="text-center">
          <p className="text-[0.52rem] uppercase tracking-[0.34em] text-gold">
            {site.monogram}
          </p>
          <h1 className="font-display text-xl leading-tight text-ink">QR untuk Tamu</h1>
        </div>
        <Link
          href="/admin"
          aria-label="Halaman admin"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper/80 text-ink-soft"
        >
          <Lock className="h-[1.05rem] w-[1.05rem]" />
        </Link>
      </header>

      <section className="no-print mt-8 text-center">
        <p className="text-[0.55rem] uppercase tracking-[0.38em] text-muted">
          Cetak & letakkan di meja
        </p>
        <h2 className="mt-3 font-display text-[2.4rem] leading-tight text-ink">
          Scan, foto, kenang.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[0.8rem] leading-relaxed text-muted">
          Tamu cukup scan QR untuk memotret mempelai atau melihat seluruh galeri.
          Kedua QR bisa dicetak dan diletakkan di meja, pintu masuk, atau kartu ucapan.
        </p>
      </section>

      <div className="no-print mt-6 rounded-3xl border border-line bg-paper/70 p-4">
        <label className="text-[0.62rem] uppercase tracking-[0.24em] text-muted">
          Alamat website
        </label>
        <input
          value={base}
          onChange={(event) => setBase(event.target.value)}
          placeholder="https://nama-website.vercel.app"
          className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[0.8rem] text-ink outline-none focus:border-gold/60"
        />
        <p className="mt-2 text-[0.62rem] leading-relaxed text-muted">
          Ganti dengan domain final setelah deploy. QR di bawah otomatis mengikuti
          alamat ini.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <QrCard
          icon={<Camera className="h-3.5 w-3.5" />}
          title="Ambil Foto"
          subtitle="Scan untuk memotret"
          description="Tamu diarahkan ke kamera langsung dari browser."
          url={cameraUrl}
          image={codes.camera}
          copied={copied === cameraUrl}
          onCopy={() => void copy(cameraUrl)}
        />
        <QrCard
          icon={<Images className="h-3.5 w-3.5" />}
          title="Lihat Galeri"
          subtitle="Scan untuk melihat foto"
          description="Semua foto dari tamu undangan tampil di sini."
          url={galleryUrl}
          image={codes.gallery}
          copied={copied === galleryUrl}
          onCopy={() => void copy(galleryUrl)}
        />
      </div>

      <div className="no-print mt-6 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-cream transition active:scale-[0.98]"
        >
          <Printer className="h-4 w-4" />
          Cetak QR
        </button>
        <Link
          href="/gallery"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-paper text-sm font-medium text-ink-soft transition active:scale-[0.98]"
        >
          <ExternalLink className="h-4 w-4" />
          Buka galeri
        </Link>
      </div>

      <p className="no-print mt-6 text-center text-[0.65rem] leading-relaxed text-muted">
        Tips: cetak ukuran A5, laminasi, lalu tempel di setiap meja. Sertakan tulisan
        “Scan untuk memotret & melihat foto”.
      </p>
    </div>
  );
}

function QrCard({
  title,
  subtitle,
  description,
  url,
  image,
  copied,
  onCopy,
  icon,
}: QrCardProps) {
  return (
    <div className={cardClass}>
      <div className="flex items-center justify-center gap-2 text-gold">
        {icon}
        <span className="text-[0.58rem] uppercase tracking-[0.3em]">{title}</span>
      </div>

      <p className="mt-2 font-display text-lg text-ink">{site.bride} &amp; {site.groom}</p>

      <div className="mx-auto mt-4 aspect-square w-full max-w-[220px] overflow-hidden rounded-2xl border border-line bg-white p-2.5">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={`QR ${title}`} className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-gold" />
          </div>
        )}
      </div>

      <p className="mt-4 font-display text-xl text-ink">{subtitle}</p>
      <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">{description}</p>

      <p className="mt-3 break-all text-[0.58rem] leading-relaxed text-muted/80">
        {url}
      </p>

      <button
        type="button"
        onClick={onCopy}
        className="no-print mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[0.62rem] text-ink-soft"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-sage" />
            Tersalin
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            Salin link
          </>
        )}
      </button>
    </div>
  );
}
