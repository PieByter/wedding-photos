# PRD — Wedding Photos

**Guest Photo Diary untuk acara pernikahan**

| Field | Detail |
| --- | --- |
| Nama produk | Wedding Photos — Guest Photo Diary |
| Versi dokumen | 1.0 (MVP) |
| Tanggal | 3 Desember 2026 |
| Status | Implemented — siap dihubungkan ke Supabase dan di-deploy |
| Pemilik produk | Pieter (mempelai) |
| Platform | Web app, mobile-first, PWA-ready |
| Repository | [github.com/PieByter/wedding-photos](https://github.com/PieByter/wedding-photos) |
| Dokumen terkait | [README](README.md), [schema Supabase](supabase/schema.sql) |

---

## 1. Ringkasan produk

Wedding Photos adalah web app tanpa install yang memungkinkan tamu undangan memotret mempelai langsung dari browser, atau mengunggah foto dari galeri HP. Semua foto masuk ke satu galeri publik yang bisa dibuka lewat QR code.

Produk terdiri dari tiga permukaan utama:

1. **Guest capture** (`/camera`) — kamera in-browser + upload dari galeri.
2. **Public gallery** (`/gallery`) — semua momen dari tamu, real-time-ish (polling 20 detik).
3. **Couple tools** (`/qr` dan `/admin`) — cetak QR dan hapus foto.

> Catatan istilah: "barcode" dalam kebutuhan pengguna mengacu pada **QR code**.

## 2. Latar belakang & masalah

Pada acara pernikahan, tamu hampir selalu mengambil foto. Masalahnya:

- Foto tersebar di puluhan HP dan tidak pernah terkumpul ke mempelai.
- Berbagi lewat WhatsApp group menghasilkan kompresi ulang, duplikat, dan foto sulit dicari.
- Meminta tamu meng-install aplikasi tertentu menambah friksi dan menurunkan partisipasi.
- Upload foto resolusi penuh secara langsung membuat storage mahal dan galeri lambat dibuka.
- Panitia tidak punya cara cepat untuk menghapus foto yang tidak pantas.

Peluang: satu QR di meja dapat mengubah setiap tamu menjadi fotografer, tanpa install dan tanpa login.

## 3. Tujuan & non-tujuan

### Tujuan (goals)

| ID | Tujuan | Alasan |
| --- | --- | --- |
| G1 | Semua foto tamu terkumpul di satu galeri | Momen tidak hilang setelah acara |
| G2 | Tamu bisa mulai memotret dalam ≤ 3 interaksi setelah scan | Minim friksi, cocok untuk semua usia |
| G3 | Upload terasa cepat di jaringan 4G | Tamu tidak menyerah di tengah jalan |
| G4 | Kualitas foto cukup baik untuk dicetak/dikenang | Nilai emosional |
| G5 | Mempelai bisa menghapus foto bermasalah | Kontrol dan kenyamanan |
| G6 | Tidak ada data sensitif (service key, EXIF lokasi) yang bocor | Privasi tamu dan mempelai |

### Non-tujuan (non-goals) — MVP

- Bukan media sosial: tidak ada like, komentar publik, follow, atau profil tamu.
- Bukan aplikasi native (Android/iOS).
- Tidak ada video, boomerang, atau filter kamera.
- Tidak ada face recognition / auto-tagging.
- Tidak ada login tamu atau sistem undangan digital.
- Tidak ada multi-tenant / multi-acara dalam satu deployment.
- Tidak ada pembayaran, tiket, atau RSVP.
- Tidak ada editing foto lanjutan atau album manual.
- Tidak ada live streaming atau photobooth terintegrasi.

## 4. Metrik keberhasilan

Karena analytics belum diinstrumentasikan di MVP, metrik diukur manual dari data galeri dan feedback.

| Metrik | Target | Cara ukur |
| --- | --- | --- |
| Foto terkumpul | ≥ 100 foto | Jumlah di galeri |
| Partisipasi tamu | ≥ 60% tamu membuka link/QR | Perkiraan dari jumlah nama unik |
| Upload success rate | ≥ 95% | Log Vercel + laporan tamu |
| Waktu upload (setelah kompresi) | Median < 5 detik di 4G | Uji manual |
| Kehilangan foto | 0 | Cross-check jumlah foto |
| Waktu hapus foto oleh admin | < 10 detik | Uji manual |
| Error yang terlihat tamu | < 2% interaksi | Log + feedback |

**Definition of done MVP:** seluruh acceptance test di §20 lolos, deploy production aktif, dan QR final sudah diuji dari iPhone + Android.

## 5. Persona & peran

### P1 — Tamu muda (25–35 tahun)

- Terbiasa scan QR dan media sosial.
- Ekspektasi: cepat, hasil bagus, bisa langsung lihat galeri.
- Pain point: aplikasi yang minta daftar akun.

### P2 — Tamu keluarga (50+ tahun)

- Mungkin belum terbiasa dengan izin kamera browser.
- Butuh tombol besar, teks jelas, dan fallback upload.
- Pain point: alur berlapis dan bahasa teknis.

### P3 — Tamu iPhone

- Foto tersimpan sebagai HEIC.
- Sensitif terhadap izin kamera dan kualitas hasil.
- Pain point: upload gagal tanpa penjelasan.

### P4 — Mempelai (admin)

- Ingin QR tercetak benar dan galeri rapi.
- Tidak mau mengurus server saat acara.
- Pain point: foto tidak pantas atau QR salah domain.

### P5 — Panitia / teman yang membantu

- Membantu tamu yang kesulitan.
- Butuh satu link admin dan pemahaman alur.

## 6. Asumsi & batasan

### Asumsi

- Satu acara, satu deployment, satu pasangan.
- 150–300 tamu; estimasi 500–1.500 foto.
- Tamu memiliki smartphone dengan browser modern dan koneksi internet.
- Mempelai memiliki akun Supabase dan Vercel.
- QR dicetak sendiri dan diletakkan di meja/pintu masuk.
- Foto yang diunggah adalah foto mempelai/suasana acara, bukan konten sensitif.

### Batasan teknis

- Kamera browser memerlukan **HTTPS** (atau `localhost`).
- Vercel Hobby membatasi body request sekitar **4,5 MB**.
- Supabase free tier menyediakan sekitar **1 GB storage**.
- Tidak ada filesystem persisten di Vercel → production wajib Supabase.
- Galeri bersifat publik via link; tidak ada autentikasi tamu.
- Kompresi dilakukan di browser, sehingga perangkat sangat tua bisa lambat.

## 7. Lingkup MVP

### In scope

- Landing page undangan dengan tombol Ambil Foto & Lihat Galeri.
- Kamera in-browser: rear/front camera, torch (jika didukung), capture, preview, retake.
- Upload multi-foto dari galeri HP.
- Kompresi client-side (maks. 2400px, JPEG).
- Nama tamu + caption opsional, nama diingat di localStorage.
- Galeri masonry dengan lightbox, navigasi, dan simpan foto.
- Auto-refresh 20 detik.
- Filter "Foto saya".
- Halaman QR: generate, ganti domain, copy link, print.
- Admin hapus foto dengan password.
- Mode lokal untuk development tanpa Supabase.
- `noindex`, PWA manifest, favicon.
- Error/loading/empty states.
- Retry upload 3x dan penanganan partial batch.

### Out of scope (MVP)

- Moderasi sebelum tayang (approval queue).
- Download semua foto (ZIP).
- Slideshow layar resepsi.
- Guestbook teks.
- Like/favorit.
- Notifikasi WhatsApp/email.
- Analytics dashboard.
- Multi-bahasa.
- Multi-acara.
- Offline upload queue.
- Watermark otomatis.

## 8. User journey

### J1 — Tamu memotret mempelai (happy path)

1. Tamu scan QR "Ambil Foto".
2. Browser membuka `/camera`, meminta izin kamera.
3. Tamu menekan shutter besar.
4. Muncul preview + field nama & caption.
5. Tamu menekan **Kirim foto**.
6. Foto dikompres, diunggah, dan muncul layar "Terima kasih".
7. Tamu bisa langsung membuka galeri.

**Edge cases:**

- Izin kamera ditolak → tampil pesan + tombol "Pakai upload".
- Kamera tidak tersedia → arahkan ke tab Upload.
- Upload gagal → retry otomatis 3x, lalu pesan error yang bisa dicoba lagi.
- Foto terlalu besar / format tidak didukung → pesan jelas, foto tetap di preview.

### J2 — Tamu upload dari galeri HP

1. Scan QR → pilih tab **Upload**.
2. Isi nama (opsional).
3. Pilih beberapa foto.
4. Lihat preview + ukuran file.
5. Tekan **Kirim N foto**.
6. Progress "Mengirim x dari N" ditampilkan.
7. Sukses → layar terima kasih.

**Edge cases:**

- Sebagian foto gagal → foto yang berhasil dihapus dari pilihan, sisanya bisa dikirim ulang.
- File > 30 MB → tidak ditambahkan, ada notifikasi.
- Lebih dari 20 foto → dibatasi, ada notifikasi.

### J3 — Tamu melihat galeri

1. Scan QR "Lihat Galeri".
2. Melihat grid semua foto, jumlah foto, dan jumlah tamu.
3. Tap foto → lightbox; geser/arrow untuk navigasi; tombol simpan.
4. Filter "Foto saya" untuk melihat foto yang ia unggah (berdasarkan nama tersimpan).

### J4 — Mempelai menyiapkan QR

1. Buka `/qr` di domain production.
2. Pastikan alamat website sudah benar.
3. Copy link atau tekan **Cetak QR**.
4. Cetak A5, laminasi, letakkan di meja.
5. Scan ulang hasil print untuk verifikasi.

### J5 — Mempelai menghapus foto

1. Buka `/admin`.
2. Masukkan `ADMIN_PASSWORD`.
3. Lihat grid foto.
4. Tekan **Hapus** → konfirmasi.
5. Sistem menghapus file dari Storage dan row dari database.
6. Galeri publik berkurang dalam ≤ 20 detik.

## 9. Kebutuhan fungsional

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| FR-01 | Konfigurasi acara terpusat | P0 | Nama, tanggal, venue, tagline, monogram diubah dari `src/config/site.ts` dan tampil di semua halaman |
| FR-02 | Landing page undangan | P0 | Menampilkan nama, tanggal, venue, dua CTA, dan strip foto terbaru; responsif 360–1440px |
| FR-03 | QR generator & print | P0 | Menghasilkan 2 QR (camera & gallery) sesuai origin/domain; bisa copy link; layout print rapi |
| FR-04 | Kamera in-browser | P0 | `getUserMedia` rear camera default; tombol ganti kamera; torch bila didukung; video preview tampil |
| FR-05 | Capture, preview, retake | P0 | Shutter menghasilkan JPEG; preview tampil; retake mengembalikan kamera; tanpa upload sebelum konfirmasi |
| FR-06 | Upload multi-foto | P0 | Bisa pilih hingga 20 foto; preview + ukuran; hapus dari pilihan; progress per batch |
| FR-07 | Kompresi client-side | P0 | Maksimal 2400px, JPEG 0.87; re-encode 0.72 jika > 3,5 MB; EXIF hilang |
| FR-08 | Identitas tamu | P1 | Nama opsional (maks. 60), caption opsional (maks. 200), nama tersimpan di localStorage |
| FR-09 | Upload API | P0 | Multipart `file` + metadata; validasi MIME, ukuran, dan teks; simpan ke Supabase |
| FR-10 | Retry & partial failure | P0 | Retry 3x dengan backoff; batch berhenti di error; foto terkirim tidak terkirim ulang |
| FR-11 | Galeri masonry | P0 | Grid responsif, lazy load, rasio foto sesuai metadata, nama tamu tampil |
| FR-12 | Lightbox | P0 | Fullscreen, prev/next, keyboard (←/→/Esc), swipe, tombol simpan, caption + waktu |
| FR-13 | Auto-refresh | P1 | Polling 20 detik saat tab aktif; refresh saat tab kembali terlihat; tombol manual |
| FR-14 | Filter "Foto saya" | P1 | Filter berdasarkan nama tersimpan; empty state khusus |
| FR-15 | Admin hapus foto | P0 | Password diverifikasi; file storage + row DB terhapus; error jelas bila password salah |
| FR-16 | Mode lokal | P1 | Tanpa env Supabase, foto disimpan di `.data`; banner peringatan tampil |
| FR-17 | State handling | P0 | Loading skeleton, empty state, error state dengan retry, tidak ada layar kosong tanpa penjelasan |
| FR-18 | Privasi & metadata | P0 | `noindex`, manifest PWA, service key hanya server, `.env` diabaikan git |
| FR-19 | Mobile-first UI | P0 | Touch target ≥ 44px, aman di safe-area iPhone, tidak ada horizontal scroll |
| FR-20 | Pagination data | P1 | API Supabase mengambil hingga 5.000 row dengan halaman 1.000 |

## 10. Kebutuhan non-fungsional

### Performance

- LCP landing page < 2,5 detik pada 4G.
- Metadata galeri 100 foto termuat < 2 detik; gambar di-lazy-load.
- Kompresi 1 foto 12 MP selesai < 3 detik di perangkat menengah.
- Upload 1 foto terkompresi < 5 detik pada 4G stabil.
- Polling galeri tidak boleh memblokir interaksi.

### Kapasitas & skalabilitas

- Mendukung 5.000 metadata foto (pagination 1.000/halaman).
- Storage dioptimalkan untuk 1.000–2.000 foto dalam satu acara.
- Tidak ada state di server selain storage/database (stateless di Vercel).

### Keamanan

- `SUPABASE_SERVICE_ROLE_KEY` hanya tersedia di server; tidak pernah masuk bundle client.
- RLS aktif; tidak ada policy anon untuk tabel `photos`.
- Admin password dibandingkan dengan `timingSafeEqual`.
- Validasi MIME whitelist, batas ukuran, dan panjang teks.
- Bucket public read adalah keputusan sadar agar galeri sederhana; foto dapat diakses siapa pun yang memiliki URL.

### Privasi

- Tidak mengumpulkan email, nomor telepon, atau lokasi.
- EXIF (termasuk GPS) dihapus oleh re-encode canvas.
- Halaman `noindex, nofollow`.
- Tidak ada facial recognition.
- Nama tamu bersifat opsional.

### Kompatibilitas

- iOS Safari 15+.
- Chrome Android 100+.
- Chrome, Edge, Safari, Firefox desktop versi terkini.
- Kamera hanya aktif di HTTPS/localhost.
- Fallback upload untuk browser tanpa dukungan kamera.

### Aksesibilitas

- Kontras teks memadai di latar cream.
- Semua tombol ikon punya `aria-label`.
- Lightbox bisa ditutup dengan Esc dan dinavigasi dengan keyboard.
- Animasi dimatikan saat `prefers-reduced-motion`.
- Touch target utama ≥ 44×44px.

### Reliabilitas

- Retry 3x untuk upload.
- Partial batch tidak menghilangkan foto yang sudah berhasil.
- Error storage/Supabase ditampilkan dalam bahasa manusia.
- Duplikasi foto mungkin terjadi bila retry setelah timeout; diterima untuk MVP.

### Observability

- Log server melalui `console.error` di Route Handlers, terlihat di Vercel Logs.
- Tidak ada APM/analytics pada MVP.
- Monitoring manual: jumlah foto, error log, kapasitas Supabase.

### Maintainability

- TypeScript strict.
- Satu sumber konfigurasi acara.
- Adapter storage (Supabase vs lokal) terisolasi di `src/lib/photo-store.ts`.
- Build dan typecheck harus lolos sebelum deploy.

## 11. Information architecture

| Route | Konten | Akses |
| --- | --- | --- |
| `/` | Undangan + CTA + strip foto | Publik |
| `/camera` | Tab Kamera & Upload | Publik |
| `/gallery` | Grid, filter, lightbox | Publik via link |
| `/qr` | Dua kartu QR + print | Publik |
| `/admin` | Login password + grid hapus | Password |

API: `/api/photos`, `/api/photos/:id`, `/api/photos/:id/file`, `/api/admin/verify`.

## 12. Prinsip desain & UX

- **Tiga ketukan ke foto:** scan → izin → shutter.
- **Tombol shutter dominan**, kontrol lain sekunder.
- **Estetika pernikahan:** cream, gold, serif Cormorant, whitespace lega, tidak ramai.
- **Bahasa Indonesia yang hangat**, tanpa istilah teknis di alur tamu.
- **Selalu ada jalan keluar:** kamera gagal → upload; upload gagal → retry.
- **Feedback jelas:** progress, success, error, jumlah foto.
- **Mobile-first:** max-width kolom di desktop, safe-area di iPhone.

## 13. Arsitektur sistem

```mermaid
flowchart LR
    G[Tamu] -->|Scan QR| B[Browser]
    B -->|HTTPS| V[Next.js di Vercel]
    V -->|Service Role| DB[(Supabase Postgres)]
    V -->|Upload/Delete| ST[(Supabase Storage)]
    ST -->|Public URL| B
    V -->|Metadata| B
```

| Komponen | Tanggung jawab |
| --- | --- |
| Next.js App Router | Halaman, UI, Route Handlers |
| Vercel | Hosting, HTTPS, serverless functions, log |
| Supabase Postgres | Metadata foto |
| Supabase Storage | File foto, bucket public read |
| Browser Canvas | Kompresi & orientasi foto |
| `qrcode` | Generate QR di client |

**Alur upload:** browser → kompres → `POST /api/photos` → validasi server → upload Storage → insert row → response `Photo` → UI update.

## 14. Data model

### Tabel `public.photos`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | `uuid` | No | PK, digenerate server (`randomUUID`) |
| `storage_path` | `text` | No | `<uuid>.<ext>` di bucket |
| `guest_name` | `text` | Yes | Maks. 60 karakter setelah sanitasi |
| `caption` | `text` | Yes | Maks. 200 karakter |
| `width` | `integer` | Yes | Lebar hasil kompresi |
| `height` | `integer` | Yes | Tinggi hasil kompresi |
| `created_at` | `timestamptz` | No | Default `now()` |

Index: `photos_created_at_idx (created_at desc)`.

### Storage

- Bucket: `wedding-photos`
- Public: `true`
- Path: `<photo-id>.<ext>`
- Cache control: 1 tahun, immutable

### RLS

- Enabled pada `photos`.
- Tidak ada policy untuk `anon`/`authenticated`.
- Service role bypass RLS dan hanya dipakai server.

## 15. API contract

### `GET /api/photos`

Response `200`:

```json
{
  "photos": [
    {
      "id": "uuid",
      "url": "https://.../wedding-photos/uuid.jpg",
      "guestName": "Sari",
      "caption": "Selamat ya!",
      "width": 1200,
      "height": 1600,
      "createdAt": "2026-12-03T06:34:02.729Z"
    }
  ]
}
```

Urut terbaru. `Cache-Control: no-store`.

### `POST /api/photos`

`multipart/form-data`:

| Field | Tipe | Wajib |
| --- | --- | --- |
| `file` | Blob JPEG/PNG/WebP/AVIF/HEIC | Ya |
| `guestName` | string | Tidak |
| `caption` | string | Tidak |
| `width` | number | Tidak |
| `height` | number | Tidak |

Respons:

- `201 { photo }`
- `400` file tidak ada / form invalid
- `413` > 30 MB
- `415` MIME tidak didukung
- `500` error storage/database

### `DELETE /api/photos/:id`

Header: `x-admin-password`.

- `200 { ok: true }`
- `401` password salah
- `503` `ADMIN_PASSWORD` belum diset
- `500` gagal hapus

### `POST /api/admin/verify`

Header: `x-admin-password`.

- `200 { ok: true }`
- `401` / `503`

### `GET /api/photos/:id/file`

Hanya mode lokal. Mengembalikan file dengan cache immutable; `404` bila tidak ada.

## 16. Detail alur upload & kompresi

1. **Sumber:** capture canvas (JPEG 0.94) atau file dari galeri.
2. **Decode:** `createImageBitmap(..., { imageOrientation: "from-image" })`; fallback `<img>`.
3. **Skala:** sisi terpanjang maksimal 2400px.
4. **Render:** canvas dengan latar putih, `imageSmoothingQuality = high`.
5. **Encode:** JPEG kualitas 0.87.
6. **Guard:** jika > 3,5 MB, encode ulang 0.72.
7. **Upload:** FormData ke `/api/photos`, retry 3x (800 ms, 1.600 ms).
8. **Batch:** diproses berurutan untuk menghemat memori; progress ditampilkan.
9. **Partial failure:** foto yang sudah sukses dihapus dari daftar pilihan; sisanya bisa dikirim ulang.
10. **Sukses:** tampilkan layar terima kasih + jumlah foto.

## 17. Alur admin

1. `/admin` meminta password.
2. `POST /api/admin/verify` memvalidasi.
3. Setelah valid, daftar foto dimuat.
4. Hapus → konfirmasi browser.
5. `DELETE /api/photos/:id` menghapus object Storage lalu row DB.
6. UI menghapus item dari grid.
7. Galeri publik menyesuaikan pada polling berikutnya.

## 18. Risiko & mitigasi

| Risiko | Peluang | Dampak | Mitigasi |
| --- | --- | --- | --- |
| Sinyal venue buruk | Tinggi | Tinggi | Kompresi, retry, anjurkan wifi, upload menyusul |
| Storage free tier habis | Sedang | Tinggi | Monitor kuota, upgrade Pro, turunkan kualitas |
| Body request Vercel > 4,5 MB | Rendah | Sedang | Kompresi 2400px + re-encode 0.72 |
| Izin kamera ditolak | Sedang | Sedang | Tab Upload + pesan jelas |
| Browser tidak decode HEIC | Rendah | Sedang | Konversi via canvas; fallback pesan |
| QR tercetak dengan domain salah | Sedang | Tinggi | Input alamat di `/qr` + tes scan sebelum cetak |
| Link galeri tersebar luas | Rendah | Sedang | Noindex, admin hapus, rotasi link manual |
| Supabase project paused | Sedang | Tinggi | Restore sebelum acara, cek H-1 |
| Service role key bocor | Rendah | Kritis | Hanya server env, tanpa `NEXT_PUBLIC_`, rotate key bila perlu |
| Duplikasi foto saat retry | Rendah | Rendah | Diterima untuk MVP |
| Admin password lemah | Sedang | Sedang | Gunakan password panjang, hanya dibagikan ke 1–2 orang |

## 19. Rencana rilis & milestone

| Fase | Deliverable | Status |
| --- | --- | --- |
| M1 — Fondasi | Next.js, Tailwind, config acara, layout | Selesai |
| M2 — Capture | Kamera, upload, kompresi, API, storage adapter | Selesai |
| M3 — Gallery | Masonry, lightbox, polling, filter | Selesai |
| M4 — Couple tools | QR studio, admin, print | Selesai |
| M5 — QA | Typecheck, build, uji end-to-end, perbaikan UX | Selesai |
| M6 — Production | Supabase, Vercel, domain, QR final | Menunggu kredensial |
| M7 — Hari-H | Monitoring, bantuan tamu, admin standby | Terjadwal |

## 20. Acceptance test (UAT)

### Build & kualitas

- [x] `npm run typecheck` lolos.
- [x] `npm run build` lolos.
- [x] Tidak ada error console di landing, camera, gallery, QR, admin.
- [x] Layout tidak horizontal-scroll di 360px.
- [x] Semua halaman punya title dan meta noindex.

### Capture & upload

- [x] Tab Upload menerima banyak foto.
- [x] Preview, ukuran file, dan hapus dari pilihan bekerja.
- [x] Kompresi menghasilkan JPEG ≤ 2400px.
- [x] Upload berhasil dan metadata tersimpan.
- [x] Upload gagal menampilkan pesan dan bisa diulang.
- [ ] Kamera fisik di iPhone dan Android (uji setelah deploy HTTPS).
- [ ] Izin kamera ditolak menampilkan fallback upload.

### Gallery

- [x] Grid masonry menampilkan foto dengan rasio benar.
- [x] Lightbox buka/tutup, panah keyboard, counter, caption, waktu.
- [x] Filter "Foto saya" bekerja berdasarkan nama.
- [x] Auto-refresh dan tombol manual bekerja.
- [x] Empty state dan error state tampil.

### QR & admin

- [x] QR ter-generate untuk URL camera & gallery.
- [x] Ganti alamat website mengubah QR.
- [x] Copy link bekerja.
- [x] Print layout menyembunyikan kontrol yang tidak perlu.
- [x] Admin menolak password salah.
- [x] Admin menghapus file + row; galeri ikut berkurang.
- [ ] Scan QR hasil cetak (uji setelah print).

### Production

- [ ] Schema Supabase dijalankan di project production.
- [ ] Env Vercel terpasang dan deploy sukses.
- [ ] Upload production masuk ke Supabase Storage.
- [ ] Galeri production bisa dibuka dari jaringan seluler.
- [ ] QR final diuji dari minimal 2 perangkat.

## 21. Rencana operasional hari-H

**H-7**

- Finalisasi nama, tanggal, venue di config.
- Jalankan schema Supabase dan isi env Vercel.
- Deploy dan tes kamera di 2 tipe HP.
- Print QR dari domain final.

**H-1**

- Cek kuota Supabase dan status project (tidak paused).
- Tes upload 10 foto, lalu hapus.
- Tes `/admin` dan pastikan password dipegang orang yang tepat.
- Siapkan QR cadangan (print 2 set).

**Hari-H**

- Pasang QR di setiap meja/pintu masuk.
- Satu orang standby memantau galeri dan menghapus foto bermasalah.
- Siapkan wifi/powerbank untuk tamu.

**H+1**

- Backup metadata dan foto dari Supabase (dashboard/CLI).
- Matikan atau batasi akses upload bila perlu.
- Simpan link galeri untuk kenangan.

## 22. Pertanyaan terbuka

1. Nama, tanggal, venue, dan monogram final?
2. Perlu custom domain (mis. `photos.nama-kalian.com`)?
3. Apakah foto harus disetujui dulu sebelum tampil?
4. Apakah perlu slideshow di layar resepsi?
5. Estimasi jumlah tamu dan target jumlah foto?
6. Siapa saja yang memegang `/admin` selama acara?
7. Apakah perlu versi bahasa Inggris untuk tamu asing?

## 23. Roadmap pasca-MVP

| Prioritas | Fitur | Nilai |
| --- | --- | --- |
| P1 | Slideshow fullscreen untuk resepsi | Engagement & dekorasi |
| P1 | Download semua foto (ZIP) | Kenangan jangka panjang |
| P2 | Like/favorit pada foto | Interaksi ringan |
| P2 | Moderasi opsional (approval) | Kontrol konten |
| P2 | Offline queue (IndexedDB) | Ketahanan sinyal buruk |
| P3 | Guestbook teks | Ucapan terpisah dari foto |
| P3 | Analytics ringan | Ukur partisipasi |
| P3 | Multi-acara | Reusable untuk acara lain |
| P3 | Watermark otomatis | Branding fotografer |

## 24. Glosarium

| Istilah | Arti |
| --- | --- |
| QR code | Kode dua dimensi yang dipindai kamera HP untuk membuka URL |
| Bucket | Wadah file di Supabase Storage |
| RLS | Row Level Security di Postgres |
| Service role | Key server Supabase yang melewati RLS |
| EXIF | Metadata foto, termasuk lokasi dan orientasi |
| PWA | Web app yang bisa di-install ke home screen |
| LCP | Largest Contentful Paint, metrik performa |
| Partial batch | Sebagian foto berhasil, sebagian gagal dalam satu pengiriman |

---

**Persetujuan:** dokumen ini menjadi acuan MVP Wedding Photos versi 1.0. Perubahan di luar lingkup dicatat sebagai roadmap atau PRD versi berikutnya.
