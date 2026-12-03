"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  ImagePlus,
  Images,
  Loader2,
  RefreshCw,
  SwitchCamera,
  Upload,
  X,
  Zap,
  ZapOff,
} from "lucide-react";
import { site } from "@/config/site";
import { formatFileSize } from "@/lib/format";
import { prepareImage } from "@/lib/image";
import { uploadPhotoWithRetry } from "@/lib/upload-client";

const NAME_KEY = "wedding-guest-name";

type Tab = "camera" | "upload";
type CameraState = "starting" | "ready" | "error";

type Shot = {
  blob: Blob;
  url: string;
};

type SelectedFile = {
  key: string;
  file: File;
  previewUrl: string;
};

const iconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper/80 text-ink-soft transition active:scale-95";

const primaryButtonClass =
  "flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-cream transition active:scale-[0.98] disabled:opacity-50";

const secondaryButtonClass =
  "flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 text-sm font-medium text-ink-soft transition active:scale-[0.98] disabled:opacity-50";

const inputClass =
  "w-full rounded-2xl border border-line bg-paper px-4 py-3.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-gold/60 focus:ring-4 focus:ring-gold/10";

export default function CaptureFlow({ localMode }: { localMode: boolean }) {
  const [tab, setTab] = useState<Tab>("camera");
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");

  const [shot, setShot] = useState<Shot | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("starting");
  const [cameraError, setCameraError] = useState("");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [selected, setSelected] = useState<SelectedFile[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ count: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<Set<string>>(new Set());

  useEffect(() => {
    const saved = window.localStorage.getItem(NAME_KEY);
    if (saved) setName(saved);
  }, []);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function trackUrl(url: string) {
    objectUrls.current.add(url);
    return url;
  }

  function releaseUrl(url: string) {
    if (objectUrls.current.delete(url)) URL.revokeObjectURL(url);
  }

  function rememberName() {
    const trimmed = name.trim();
    if (trimmed) window.localStorage.setItem(NAME_KEY, trimmed);
    else window.localStorage.removeItem(NAME_KEY);
  }

  const stopCamera = useCallback(() => {
    requestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setTorchAvailable(false);
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    const requestId = requestRef.current;

    setCameraState("starting");
    setCameraError("");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Browser ini tidak mendukung kamera. Pakai tab Upload, ya.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 2560 },
          height: { ideal: 1920 },
        },
        audio: false,
      });

      if (requestRef.current !== requestId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }

      const track = stream.getVideoTracks()[0];
      const capabilities = track?.getCapabilities?.() as
        | (MediaTrackCapabilities & { torch?: boolean })
        | undefined;

      setTorchAvailable(Boolean(capabilities?.torch));
      setCameraState("ready");
    } catch (err) {
      if (requestRef.current !== requestId) return;

      const message =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "SecurityError")
          ? "Izin kamera ditolak. Aktifkan izin kamera di browser, atau pakai tab Upload."
          : err instanceof DOMException &&
              (err.name === "NotFoundError" ||
                err.name === "DevicesNotFoundError" ||
                err.name === "OverconstrainedError")
            ? "Kamera tidak ditemukan di perangkat ini. Pakai tab Upload, ya."
            : err instanceof DOMException && err.name === "NotReadableError"
              ? "Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi."
              : err instanceof Error
                ? err.message
                : "Kamera tidak bisa dibuka. Pakai tab Upload, ya.";

      setCameraError(message);
      setCameraState("error");
    }
  }, [facing, stopCamera]);

  useEffect(() => {
    if (tab !== "camera" || shot || done) return;

    void startCamera();
    return () => stopCamera();
  }, [tab, shot, done, startCamera, stopCamera]);

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facing === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setShot({ blob, url: trackUrl(URL.createObjectURL(blob)) });
        stopCamera();
        navigator.vibrate?.(12);
      },
      "image/jpeg",
      0.94,
    );
  }, [facing, stopCamera]);

  function retake() {
    if (shot) releaseUrl(shot.url);
    setShot(null);
    setError("");
  }

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;

    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next }],
      } as unknown as MediaTrackConstraints);
      setTorchOn(next);
    } catch {
      setTorchAvailable(false);
      setTorchOn(false);
    }
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    setError("");

    const incoming = Array.from(fileList);
    const images = incoming.filter(
      (file) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name),
    );
    const tooBig = images.filter((file) => file.size > site.maxFileMb * 1024 * 1024);
    const valid = images.filter((file) => file.size <= site.maxFileMb * 1024 * 1024);
    const room = Math.max(0, site.maxFilesPerUpload - selected.length);
    const accepted = valid.slice(0, room);

    const next: SelectedFile[] = accepted.map((file) => ({
      key: crypto.randomUUID(),
      file,
      previewUrl: trackUrl(URL.createObjectURL(file)),
    }));

    setSelected((prev) => [...prev, ...next]);

    const notes: string[] = [];
    if (tooBig.length > 0) {
      notes.push(`${tooBig.length} foto lebih dari ${site.maxFileMb} MB tidak ditambahkan.`);
    }
    if (valid.length > room) {
      notes.push(`Maksimal ${site.maxFilesPerUpload} foto sekali kirim.`);
    }
    if (notes.length > 0) setError(notes.join(" "));
  }

  function removeFile(key: string) {
    setSelected((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target) releaseUrl(target.previewUrl);
      return prev.filter((item) => item.key !== key);
    });
  }

  async function sendShot() {
    if (!shot || sending) return;

    setSending(true);
    setError("");

    try {
      const prepared = await prepareImage(shot.blob);
      await uploadPhotoWithRetry(prepared.blob, {
        guestName: name,
        caption,
        width: prepared.width,
        height: prepared.height,
      });

      releaseUrl(shot.url);
      setShot(null);
      setCaption("");
      rememberName();
      setDone({ count: 1 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim foto. Coba lagi, ya.");
    } finally {
      setSending(false);
    }
  }

  async function sendFiles() {
    if (selected.length === 0 || sending) return;

    setSending(true);
    setError("");
    setProgress({ done: 0, total: selected.length });

    let sent = 0;

    try {
      for (const item of selected) {
        setProgress({ done: sent, total: selected.length });

        const prepared = await prepareImage(item.file);
        await uploadPhotoWithRetry(prepared.blob, {
          guestName: name,
          caption: "",
          width: prepared.width,
          height: prepared.height,
        });

        sent += 1;
        releaseUrl(item.previewUrl);
        setProgress({ done: sent, total: selected.length });
      }

      setSelected([]);
      rememberName();
      setDone({ count: sent });
    } catch (err) {
      if (sent > 0) setSelected((prev) => prev.slice(sent));
      setError(
        err instanceof Error
          ? `${sent > 0 ? `${sent} foto berhasil dikirim. ` : ""}${err.message}`
          : "Gagal mengirim foto. Coba lagi, ya.",
      );
    } finally {
      setSending(false);
      setProgress(null);
    }
  }

  const header = (
    <header className="flex items-center justify-between">
      <Link href="/" aria-label="Kembali ke halaman utama" className={iconButtonClass}>
        <ArrowLeft className="h-[1.05rem] w-[1.05rem]" />
      </Link>
      <div className="text-center">
        <p className="text-[0.52rem] uppercase tracking-[0.34em] text-gold">
          {site.monogram}
        </p>
        <h1 className="font-display text-xl leading-tight text-ink">Ambil Foto</h1>
      </div>
      <Link href="/gallery" aria-label="Lihat galeri" className={iconButtonClass}>
        <Images className="h-[1.05rem] w-[1.05rem]" />
      </Link>
    </header>
  );

  if (done) {
    const guest = name.trim();

    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-10 pt-5">
        {header}

        <div className="animate-rise flex flex-1 flex-col items-center justify-center pb-16 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-gold/40">
            <div className="animate-scale-in flex h-16 w-16 items-center justify-center rounded-full bg-gold text-cream">
              <Check className="h-7 w-7" strokeWidth={2.5} />
            </div>
          </div>

          <p className="mt-7 text-[0.58rem] uppercase tracking-[0.36em] text-gold">
            Foto tersimpan
          </p>
          <h2 className="mt-2 font-display text-4xl text-ink">{site.thankYouTitle}</h2>
          <p className="mt-3 max-w-[17rem] text-sm leading-relaxed text-muted">
            {guest
              ? `${guest}, foto kamu sudah masuk ke galeri kami.`
              : `${done.count} foto kamu sudah masuk ke galeri kami.`}
          </p>

          <div className="mt-8 w-full space-y-3">
            <button
              type="button"
              onClick={() => {
                setDone(null);
                setTab("camera");
              }}
              className={`${primaryButtonClass} w-full`}
            >
              <Camera className="h-4 w-4" />
              Ambil foto lagi
            </button>
            <Link href="/gallery" className={`${secondaryButtonClass} w-full`}>
              <Images className="h-4 w-4" />
              Lihat galeri
            </Link>
          </div>

          <p className="mt-6 text-[0.65rem] text-muted">
            Foto otomatis dikompres supaya galeri tetap cepat.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-8 pt-5">
      {header}

      {localMode && (
        <p className="mt-4 rounded-2xl border border-gold/30 bg-gold-soft/40 px-4 py-2.5 text-center text-[0.66rem] leading-relaxed text-ink-soft">
          Mode uji lokal — foto disimpan di komputer ini. Hubungkan Supabase
          sebelum dipakai tamu.
        </p>
      )}

      {!shot && (
        <div className="mt-4 grid grid-cols-2 rounded-full bg-ink/[0.06] p-1 text-[0.8rem] font-medium">
          <button
            type="button"
            onClick={() => setTab("camera")}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-full transition ${
              tab === "camera" ? "bg-paper text-ink shadow-sm" : "text-muted"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Kamera
          </button>
          <button
            type="button"
            onClick={() => setTab("upload")}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-full transition ${
              tab === "upload" ? "bg-paper text-ink shadow-sm" : "text-muted"
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload
          </button>
        </div>
      )}

      {tab === "camera" && !shot && (
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
          <div className="relative min-h-[17rem] flex-1 overflow-hidden rounded-[2rem] bg-ink max-h-[calc(100dvh_-_19rem)]">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`h-full w-full object-cover ${
                facing === "user" ? "-scale-x-100" : ""
              }`}
            />

            {cameraState !== "ready" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/95 px-8 text-center">
                {cameraState === "starting" ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-gold" />
                    <p className="text-sm text-cream/70">Menyiapkan kamera…</p>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-7 w-7 text-gold" />
                    <p className="text-[0.8rem] leading-relaxed text-cream/80">
                      {cameraError}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="rounded-full bg-cream px-4 py-2 text-xs font-medium text-ink"
                      >
                        Coba lagi
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("upload")}
                        className="rounded-full border border-cream/30 px-4 py-2 text-xs text-cream"
                      >
                        Pakai upload
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="pointer-events-none absolute left-4 top-4 h-8 w-8 rounded-tl-2xl border-l border-t border-cream/40" />
            <div className="pointer-events-none absolute bottom-4 right-4 h-8 w-8 rounded-br-2xl border-b border-r border-cream/40" />
          </div>

          <div className="mt-5 flex items-center justify-center gap-7">
            <button
              type="button"
              onClick={() => void toggleTorch()}
              disabled={!torchAvailable}
              aria-label={torchOn ? "Matikan flash" : "Nyalakan flash"}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink-soft transition disabled:opacity-35"
            >
              {torchOn ? <Zap className="h-4 w-4" /> : <ZapOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={capture}
              disabled={cameraState !== "ready"}
              aria-label="Ambil foto"
              className="group relative h-[5.4rem] w-[5.4rem] rounded-full border border-ink/15 p-2 transition disabled:opacity-40"
            >
              <span className="block h-full w-full rounded-full bg-ink transition duration-200 group-active:scale-90" />
            </button>

            <button
              type="button"
              onClick={() =>
                setFacing((current) => (current === "environment" ? "user" : "environment"))
              }
              aria-label="Ganti kamera"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink-soft transition"
            >
              <SwitchCamera className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-4 text-center text-[0.68rem] text-muted">
            Ketuk tombol besar untuk memotret mempelai
          </p>
        </div>
      )}

      {tab === "upload" && !shot && (
        <div className="mt-5 space-y-4">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nama kamu (opsional)"
            maxLength={60}
            className={inputClass}
          />

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[2rem] border border-dashed border-gold/50 bg-paper/70 px-6 py-10 text-center transition hover:bg-paper">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold">
              <ImagePlus className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium text-ink">Pilih foto dari galeri</span>
            <span className="text-[0.68rem] text-muted">
              Bisa pilih beberapa foto sekaligus
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {selected.length > 0 && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {selected.map((item) => (
                  <div
                    key={item.key}
                    className="relative aspect-square overflow-hidden rounded-xl bg-line"
                  >
                    <div className="absolute inset-0 flex items-center justify-center text-muted">
                      <ImagePlus className="h-4 w-4" />
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt=""
                      className="relative h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(item.key)}
                      disabled={sending}
                      aria-label="Hapus dari pilihan"
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1 pt-4 text-[0.55rem] text-white/80">
                      {formatFileSize(item.file.size)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[0.68rem] text-muted">
                {selected.length} foto dipilih · otomatis dikompres sebelum dikirim
              </p>
            </>
          )}

          {error && <ErrorNote message={error} />}

          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => void sendFiles()}
              disabled={sending}
              className={`${primaryButtonClass} w-full`}
            >
              {sending && progress ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim {Math.min(progress.done + 1, progress.total)} dari{" "}
                  {progress.total}…
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Kirim {selected.length} foto
                </>
              )}
            </button>
          )}
        </div>
      )}

      {shot && (
        <div className="animate-fade mt-4">
          <div className="relative aspect-[3/4] overflow-hidden rounded-[2rem] bg-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shot.url}
              alt="Pratinjau foto"
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={retake}
              disabled={sending}
              aria-label="Tutup pratinjau"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-cream backdrop-blur"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama kamu (opsional)"
              maxLength={60}
              className={inputClass}
            />
            <input
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Caption atau ucapan (opsional)"
              maxLength={140}
              className={inputClass}
            />

            {error && <ErrorNote message={error} />}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={retake}
                disabled={sending}
                className={`${secondaryButtonClass} flex-1`}
              >
                <RefreshCw className="h-4 w-4" />
                Ulangi
              </button>
              <button
                type="button"
                onClick={() => void sendShot()}
                disabled={sending}
                className={`${primaryButtonClass} flex-[1.35]`}
              >
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengirim…
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Kirim foto
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.72rem] leading-relaxed text-red-700">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
