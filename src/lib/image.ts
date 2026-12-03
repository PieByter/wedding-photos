export type PreparedImage = {
  blob: Blob;
  width: number;
  height: number;
};

const MAX_DIMENSION = 2400;
const JPEG_QUALITY = 0.87;

/**
 * Kompres foto di browser sebelum diunggah.
 * Hasilnya selalu JPEG, sudah di-rotate sesuai EXIF, dan sisi terpanjang
 * maksimal 2400px supaya hemat storage dan cepat dibuka di galeri.
 */
export async function prepareImage(
  source: Blob,
  options?: { maxDim?: number; quality?: number },
): Promise<PreparedImage> {
  const maxDim = options?.maxDim ?? MAX_DIMENSION;
  const quality = options?.quality ?? JPEG_QUALITY;

  const image = await loadImage(source);
  const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", quality);
    });

    if (!blob) throw new Error("Gagal memproses foto.");

    // Jaga-jaga supaya tetap di bawah limit body request Vercel (4,5 MB).
    if (blob.size > 3_500_000) {
      const smaller = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.72);
      });
      if (smaller && smaller.size < blob.size) {
        return { blob: smaller, width, height };
      }
    }

    return { blob, width, height };
  } finally {
    image.bitmap?.close();
  }
}

type LoadedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  bitmap?: ImageBitmap;
};

async function loadImage(source: Blob): Promise<LoadedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, bitmap };
    } catch {
      // Beberapa browser tidak bisa decode format tertentu lewat createImageBitmap.
    }
  }

  const url = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Format foto tidak didukung. Coba foto lain, ya."));
      element.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}
