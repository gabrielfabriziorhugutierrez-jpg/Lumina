/**
 * Compresión en el navegador: redimensiona a ≤2560px y recodifica a WebP hasta caber en `maxBytes`.
 * Necesario porque las Vercel Functions aceptan ~4.5 MB por petición.
 */
export async function compressImage(file: File, maxBytes: number): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.88, 0.78, 0.68, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
    if (blob && blob.size <= maxBytes) {
      return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
    }
  }
  throw new Error("No se pudo reducir la imagen al tamaño permitido.");
}
