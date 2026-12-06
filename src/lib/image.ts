import { putImage } from "./imageStore";
import { loadImage, readFileAsDataUrl } from "./format";

const MAX_BYTES = 1_500_000;

/**
 * Reads an image file and downsizes it before it is stored in IndexedDB.
 * SVG files are kept as-is so they remain sharp.
 */
export async function prepareImageBlob(
  file: File,
  maxDimension = 700
): Promise<Blob> {
  if (file.type === "image/svg+xml") return file;

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return file;

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const shouldReencode = scale < 1 || file.size > MAX_BYTES;
  if (!shouldReencode) return file;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not process image"));
    }, "image/png");
  });
}

export async function storeUploadedImage(
  file: File,
  maxDimension = 700
): Promise<string> {
  const blob = await prepareImageBlob(file, maxDimension);
  return putImage(blob);
}
