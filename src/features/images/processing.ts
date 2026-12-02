import "server-only";
import sharp from "sharp";
import { ALLOWED_FORMATS } from "./schemas";

export class ImageValidationError extends Error {}

export interface ProcessedImage {
  original: Buffer; preview: Buffer; width: number; height: number;
}

/**
 * Valida el contenido REAL (magic bytes vía sharp, no el MIME declarado), corrige la
 * orientación EXIF, elimina metadatos y genera: original ≤3840px y preview 1080px, ambos WebP.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  let meta;
  try {
    meta = await sharp(input, { limitInputPixels: 100_000_000 }).metadata();
  } catch {
    throw new ImageValidationError("El archivo no es una imagen válida.");
  }
  if (!meta.format || !(ALLOWED_FORMATS as readonly string[]).includes(meta.format)) {
    throw new ImageValidationError("Formato no soportado. Usa JPG, PNG, WebP, GIF o AVIF.");
  }
  const base = sharp(input, { limitInputPixels: 100_000_000 }).rotate();
  const original = await base
    .clone()
    .resize({ width: 3840, height: 3840, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer({ resolveWithObject: true });
  const preview = await base.clone().resize({ width: 1080, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  return { original: original.data, preview, width: original.info.width, height: original.info.height };
}
