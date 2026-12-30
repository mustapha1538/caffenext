// Reduce photo transfer size before upload. The server independently decodes,
// validates, and re-encodes every image; this is a bandwidth optimization only.
export async function prepareProductPhoto(
  file: File,
  maxEdge = 1600,
): Promise<Blob> {
  if (
    !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)
  ) {
    throw new Error("Choisissez des photos JPG, PNG, WebP ou AVIF.");
  }
  const image = await createImageBitmap(file);
  try {
    if (image.width * image.height > 20_000_000)
      throw new Error("Utilisez des photos de 20 mégapixels maximum.");
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error(
        "Ce navigateur n’a pas pu préparer la photo. Essayez un autre navigateur.",
      );
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(
                new Error(
                  "Impossible de préparer cette photo. Essayez-en une autre.",
                ),
              ),
        "image/webp",
        0.85,
      ),
    );
  } finally {
    image.close();
  }
}
