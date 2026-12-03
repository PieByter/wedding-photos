# Wedding Photos

**Galeri foto tamu undangan.** Tamu scan QR → memotret mempelai langsung dari browser atau upload dari galeri HP → semua foto masuk ke satu galeri publik yang bisa dibuka lewat QR kedua.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Storage-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Deploy with Vercel](https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel)](https://vercel.com)

> Status: **MVP selesai**, sudah diuji end-to-end dan siap dihubungkan ke Supabase lalu di-deploy ke Vercel.

---

## Daftar isi

- [Tentang](#tentang)
- [Fitur](#fitur)
- [Alur pemakaian](#alur-pemakaian)
- [Tech stack](#tech-stack)
- [Mulai cepat (mode lokal)](#mulai-cepat-mode-lokal)
- [Setup production (Supabase)](#setup-production-supabase)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Personalisasi](#personalisasi)
- [Halaman](#halaman)
- [API](#api)
- [Data model](#data-model)
- [Penyimpanan & biaya](#penyimpanan--biaya)
- [Keamanan & privasi](#keamanan--privasi)
- [Checklist hari-H](#checklist-hari-h)
- [Troubleshooting](#troubleshooting)
- [Struktur project](#struktur-project)
- [Scripts](#scripts)
- [Roadmap](#roadmap)
- [Dokumentasi](#dokumentasi)

---

## Tentang

Saat resepsi, foto dari tamu biasanya tersebar di puluhan HP dan hilang setelah acara. Aplikasi ini menyatukan semuanya:

1. Di setiap meja ada **QR "Ambil Foto"**. Tamu scan, kamera browser langsung terbuka.
2. Foto dikompres di HP tamu, lalu diunggah ke Supabase Storage.
3. Ada **QR "Lihat Galeri"** untuk melihat semua foto yang diambil tamu, kapan saja.
4. Mempelai bisa menghapus foto yang tidak pantas lewat halaman admin.

Dirancang **mobile-first**, tanpa install aplikasi, dan tanpa login untuk tamu.

## Fitur

- **Kamera dalam browser** — live preview, tombol shutter besar, ganti kamera depan/belakang, flash/torch bila didukung.
- **Upload dari galeri HP** — pilih beberapa foto sekaligus, dengan preview dan progress.
- **Kompresi otomatis** — sisi terpanjang maksimal 2400px, JPEG kualitas 0.87. Jika hasilnya masih > 3,5 MB, otomatis dikompres ulang agar aman dari limit request Vercel.
- **Nama & caption** — tamu bisa menambahkan nama dan ucapan (opsional).
- **Galeri publik** — masonry grid, lightbox, navigasi keyboard/swipe, tombol simpan foto.
- **Filter "Foto saya"** — berdasarkan nama yang tersimpan di browser tamu.
- **Auto-refresh** — galeri memuat foto baru setiap 20 detik dan saat tab kembali aktif.
- **Halaman QR** — generate QR "Ambil Foto" dan "Lihat Galeri", bisa ganti domain, copy link, dan langsung print.
- **Admin** — hapus foto dengan password (`ADMIN_PASSWORD`).
- **Mode lokal** — bisa dicoba tanpa Supabase; foto disimpan di folder `.data/`.
- **Privasi** — halaman `noindex`, EXIF/lokasi hilang saat kompresi, service role key tidak pernah sampai ke browser.

## Alur pemakaian

```mermaid
flowchart TD
    A[Tamu scan QR di meja] --> B[Izinkan kamera]
    B --> C[Potret mempelai]
    C --> D[Isi nama & caption opsional]
    D --> E[Kompres foto di browser]
    E --> F[Upload ke Supabase Storage]
    F --> G[Metadata masuk Postgres]
    G --> H[Galeri publik]

    I[Tamu lain scan QR Galeri] --> H
    H --> J[Lihat, geser, simpan foto]
```

1. **Tamu** — scan QR → foto/upload → kirim → selesai dalam hitungan detik.
2. **Tamu lain** — scan QR galeri → lihat semua momen.
3. **Mempelai** — print QR dari `/qr`, pantau galeri, hapus foto lewat `/admin`.

## Tech stack

| Layer | Teknologi |
| --- | --- |
| Framework | Next.js 16 (App Router, Route Handlers, Turbopack) |
| Bahasa | TypeScript |
| UI | Tailwind CSS 4, lucide-react, next/font (Cormorant Garamond + Inter) |
| Database | Supabase Postgres — tabel `photos` |
| Storage | Supabase Storage — bucket `wedding-photos` (public read) |
| QR | [`qrcode`](https://www.npmjs.com/package/qrcode) (digenerate di browser) |
| Deployment | Vercel |
| Image processing | Canvas API di browser (tanpa dependency native) |

## Mulai cepat (mode lokal)

Butuh **Node.js 20+**.

```bash
git clone https://github.com/PieByter/wedding-photos.git
cd wedding-photos
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Tanpa environment variable apa pun, aplikasi berjalan dalam **mode lokal**:

- foto disimpan di `.data/photos/`
- metadata disimpan di `.data/photos.json`
- cocok untuk uji coba di komputer sendiri
- **tidak bisa dipakai di Vercel**, karena filesystem serverless bersifat read-only

> Kamera browser hanya bisa dibuka di `localhost` atau HTTPS. Jika muncul pesan "Kamera tidak ditemukan", gunakan tab **Upload** atau buka lewat domain HTTPS.

## Setup production (Supabase)

### 1. Buat project Supabase

Buat project baru di [supabase.com](https://supabase.com). Catat **Project URL** dan **service_role key** dari **Project Settings → API**.

> Gunakan **service_role** key, bukan anon key. Key ini hanya boleh ada di server.

### 2. Jalankan schema

Buka **SQL Editor → New query**, tempel seluruh isi [`supabase/schema.sql`](supabase/schema.sql), lalu **Run**.

File tersebut akan membuat:

- bucket `wedding-photos` (public read)
- tabel `photos`
- index `created_at`
- RLS aktif tanpa policy publik (akses hanya lewat service role di server)

### 3. Isi environment variable

Copy `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Lalu isi:

```env
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
ADMIN_PASSWORD=password-rahasia-kalian
```

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `SUPABASE_URL` | Ya untuk production | Project URL Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya untuk production | Hanya dipakai di server. **Jangan** beri prefix `NEXT_PUBLIC_` |
| `ADMIN_PASSWORD` | Disarankan | Password untuk membuka `/admin` dan menghapus foto |

Restart `npm run dev`. Badge "Mode uji lokal" akan hilang dan foto masuk ke Supabase.

## Deploy ke Vercel

1. Push repository ke GitHub (repo ini: `PieByter/wedding-photos`).
2. Buka [vercel.com](https://vercel.com) → **Add New → Project** → import repo.
3. Tambahkan environment variable di Vercel:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD`
4. Deploy.
5. Buka `https://domain-kalian.vercel.app/qr`.
6. Ganti **Alamat website** ke domain final, lalu **Cetak QR**.
7. Tes scan QR yang sudah dicetak dari minimal satu iPhone dan satu Android.

> Jangan cetak QR dari `localhost`, karena QR akan mengarah ke alamat lokal.

## Personalisasi

Semua teks undangan ada di satu file: [`src/config/site.ts`](src/config/site.ts).

```ts
export const site = {
  bride: "Ayu",
  groom: "Bima",
  monogram: "A & B",
  dateShort: "12 . 12 . 2026",
  venue: "The Grand Ballroom",
  city: "Jakarta",
  tagline: "Abadikan momen kami dari sudut pandangmu...",
  // ...
};
```

Yang perlu diganti sebelum print QR:

- nama mempelai dan monogram
- tanggal dan venue
- tagline / kalimat sambutan
- `ADMIN_PASSWORD` di environment

## Halaman

| Route | Fungsi | Akses |
| --- | --- | --- |
| `/` | Halaman utama undangan + strip foto terbaru | Publik |
| `/camera` | Ambil foto / upload untuk tamu | Publik |
| `/gallery` | Galeri semua foto | Publik (via link/QR) |
| `/qr` | Generate, copy link, dan cetak QR | Publik |
| `/admin` | Hapus foto | Password (`ADMIN_PASSWORD`) |

## API

| Method | Endpoint | Fungsi | Akses |
| --- | --- | --- | --- |
| `GET` | `/api/photos` | Daftar foto terbaru | Publik |
| `POST` | `/api/photos` | Upload foto (multipart form) | Publik, divalidasi |
| `DELETE` | `/api/photos/:id` | Hapus foto + file storage | Header `x-admin-password` |
| `GET` | `/api/photos/:id/file` | Serve file di mode lokal | Development |
| `POST` | `/api/admin/verify` | Verifikasi password admin | Header `x-admin-password` |

Validasi upload:

- hanya `jpeg`, `png`, `webp`, `avif`, `heic`, `heif`
- maksimal **30 MB** per file (sebelum kompresi)
- nama maksimal 60 karakter, caption maksimal 200 karakter
- metadata (`width`, `height`) dibatasi agar tidak aneh

## Data model

### Tabel `photos`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `uuid` (PK) | Digenerate server |
| `storage_path` | `text` | Path file di bucket |
| `guest_name` | `text` | Opsional |
| `caption` | `text` | Opsional |
| `width` | `integer` | Lebar setelah kompresi |
| `height` | `integer` | Tinggi setelah kompresi |
| `created_at` | `timestamptz` | Default `now()` |

### Storage

- Bucket: `wedding-photos`
- Public read: ya (agar gallery bisa menampilkan foto tanpa signed URL)
- Write: hanya lewat service role dari API route

## Penyimpanan & biaya

- Foto dikompres ke maksimal **2400px** di browser. Rata-rata hasilnya ±0,6–1,5 MB per foto.
- Supabase free tier saat ini memberi sekitar **1 GB storage** — cukup untuk kurang lebih **800–1.200 foto**. Cek dashboard Supabase untuk angka terbaru.
- Kalau acara besar: upgrade Supabase Pro hanya selama bulan acara, atau turunkan `MAX_DIMENSION` / `JPEG_QUALITY` di [`src/lib/image.ts`](src/lib/image.ts).
- Upload lewat Vercel Hobby dibatasi sekitar **4,5 MB per request**. Karena foto sudah dikompres, ukurannya jauh di bawah batas tersebut. Ada juga fallback kompresi ulang jika hasil pertama > 3,5 MB.
- Vercel free tier memberi bandwidth besar (saat ini 100 GB/bulan), cukup untuk galeri satu acara.

## Keamanan & privasi

- `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server (Route Handlers). Tidak pernah dikirim ke client.
- RLS aktif dan **tidak ada policy** untuk anon. Tabel hanya bisa diakses lewat service role.
- Bucket public read diperlukan agar foto bisa tampil di galeri. Siapa pun yang punya URL foto bisa membukanya.
- Galeri bersifat **publik via link/QR** — tidak ada login tamu. Jangan sebarkan link ke media sosial.
- Semua halaman diberi `noindex` supaya tidak muncul di Google.
- Kompresi canvas menghapus metadata EXIF, termasuk lokasi pengambilan foto.
- Admin memakai password dari environment, dibandingkan dengan `timingSafeEqual`.
- Belum ada rate limiting. Untuk acara pribadi ini diterima; tambahkan rate limit bila link tersebar luas.

## Checklist hari-H

- [ ] Nama, tanggal, venue sudah diganti di `src/config/site.ts`
- [ ] `supabase/schema.sql` sudah dijalankan
- [ ] Environment variable sudah diisi di Vercel
- [ ] Deploy sukses dan halaman utama terbuka
- [ ] Tes kamera di **iPhone** dan **Android**
- [ ] Tes upload 10 foto sekaligus
- [ ] Tes `/admin` dan pastikan password benar
- [ ] QR dicetak dari domain final (bukan localhost)
- [ ] Hasil print di-scan ulang dan mengarah ke URL yang benar
- [ ] Supabase project tidak dalam keadaan paused
- [ ] Siapkan powerbank / wifi cadangan untuk tamu
- [ ] Putuskan siapa yang memegang akses `/admin` selama acara

## Troubleshooting

| Masalah | Penyebab | Solusi |
| --- | --- | --- |
| Kamera tidak terbuka | Bukan HTTPS, izin ditolak, atau kamera dipakai app lain | Buka via HTTPS/Vercel, izinkan kamera, atau pakai tab Upload |
| "Supabase belum dikonfigurasi" | Env belum diisi | Isi `.env.local` / Environment Variables Vercel lalu restart |
| Foto tidak muncul di galeri | Bucket private atau schema belum dijalankan | Jalankan ulang `supabase/schema.sql`, pastikan bucket public |
| Admin error 503 | `ADMIN_PASSWORD` kosong | Set env lalu redeploy |
| Upload gagal 413 | File terlalu besar | Kompresi sudah otomatis; pilih foto lain atau turunkan kualitas di `image.ts` |
| QR mengarah ke localhost | QR dicetak dari dev server | Buka `/qr` di domain Vercel, ganti alamat, cetak ulang |
| Supabase paused | Free tier tidak aktif | Restore project sebelum acara |
| Foto baru telat muncul | Auto-refresh 20 detik | Tunggu atau tekan tombol refresh |

## Struktur project

```
src/
├─ app/
│  ├─ page.tsx                 # Landing undangan
│  ├─ camera/page.tsx          # Ambil foto / upload
│  ├─ gallery/page.tsx         # Galeri publik
│  ├─ qr/page.tsx              # Generate & cetak QR
│  ├─ admin/page.tsx           # Hapus foto
│  ├─ api/
│  │  ├─ photos/               # GET, POST, DELETE, serve file lokal
│  │  └─ admin/verify/         # Verifikasi password admin
│  ├─ layout.tsx
│  ├─ globals.css
│  ├─ manifest.ts
│  └─ icon.svg
├─ components/
│  ├─ CaptureFlow.tsx          # Kamera + upload + success state
│  ├─ Gallery.tsx              # Grid, filter, polling
│  ├─ PhotoLightbox.tsx        # Fullscreen viewer
│  ├─ RecentStrip.tsx          # Strip foto di landing
│  ├─ QrStudio.tsx             # QR generator + print
│  └─ AdminPanel.tsx           # Admin
├─ config/site.ts              # Nama, tanggal, teks undangan
└─ lib/
   ├─ photo-store.ts           # Supabase / local storage adapter
   ├─ image.ts                 # Kompresi canvas
   ├─ upload-client.ts         # Upload + retry
   ├─ env.ts
   ├─ format.ts
   └─ types.ts

supabase/schema.sql            # Setup bucket + tabel + RLS
PRD.md                         # Product Requirements Document
```

## Scripts

| Command | Fungsi |
| --- | --- |
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Jalankan hasil build |
| `npm run typecheck` | Cek TypeScript tanpa emit |

## Roadmap

Ide pengembangan berikutnya (belum termasuk MVP):

- **Slideshow** fullscreen untuk layar resepsi, auto-advance foto terbaru.
- **Download semua foto** dalam satu ZIP.
- **Guestbook** ucapan teks terpisah dari foto.
- **Like / love** pada foto favorit.
- **Moderasi opsional** — foto tampil setelah disetujui mempelai.
- **Offline queue** — simpan foto di IndexedDB saat sinyal buruk, upload otomatis saat online.
- **Multi-acara** — satu deployment untuk beberapa pasangan.
- **Analytics** ringan untuk memantau jumlah upload dan tamu.

## Dokumentasi

- [Product Requirements Document (PRD)](PRD.md) — latar belakang, persona, kebutuhan fungsional/non-fungsional, risiko, dan checklist acceptance.
- [Schema Supabase](supabase/schema.sql)

---

Dibuat untuk keperluan pribadi. Silakan gunakan sebagai referensi.
