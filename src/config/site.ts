/**
 * Konfigurasi utama undangan.
 * Ganti nilai di bawah ini dengan data kalian sebelum deploy.
 */
export const site = {
  bride: "Ayu",
  groom: "Bima",
  monogram: "A & B",

  eventTitle: "The Wedding Of",
  dateLabel: "Sabtu, 12 Desember 2026",
  dateShort: "12 . 12 . 2026",
  venue: "The Grand Ballroom",
  city: "Jakarta",

  tagline:
    "Abadikan momen kami dari sudut pandangmu. Setiap foto akan menjadi kenangan yang kami simpan selamanya.",

  galleryTitle: "Galeri Tamu",
  gallerySubtitle: "Semua momen yang diabadikan oleh tamu undangan.",

  thankYouTitle: "Terima kasih!",
  thankYouText: "Foto kamu sudah masuk ke galeri kami.",

  /** Batas ukuran file mentah yang boleh diunggah (MB). */
  maxFileMb: 30,
  /** Maksimal foto per sekali pilih di tab upload. */
  maxFilesPerUpload: 20,
} as const;
