// Reduce photo transfer size before upload. The server independently decodes,
// validates, and re-encodes every image; this is a bandwidth optimization only.
export async function prepareProductPhoto(file: File): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose JPG, PNG, or WebP photos.");
  }
  const image = await createImageBitmap(file);
  try {
    if (image.width * image.height > 20_000_000)
      throw new Error("Use images of 20 megapixels or smaller.");
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error(
        "This browser could not prepare the image. Try a different browser.",
      );
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(
                new Error("Could not prepare that photo. Try another image."),
              ),
        "image/webp",
        0.85,
      ),
    );
  } finally {
    image.close();
  }
}
