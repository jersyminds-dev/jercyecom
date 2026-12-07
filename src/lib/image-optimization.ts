export async function optimizeImageForStorage(
  file: File,
  maxStorageBytes = 300 * 1024,
): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    let width = Math.max(1, Math.round(bitmap.width * scale));
    let height = Math.max(1, Math.round(bitmap.height * scale));

    for (let attempt = 0; attempt < 12; attempt += 1) {
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is unavailable.");
      context.drawImage(bitmap, 0, 0, width, height);

      for (const quality of [0.85, 0.7, 0.55, 0.4]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", quality),
        );
        if (blob && blob.size <= maxStorageBytes) {
          const reader = new FileReader();
          return await new Promise<string>((resolve, reject) => {
            reader.onload = () =>
              typeof reader.result === "string"
                ? resolve(reader.result)
                : reject(new Error("Could not read the optimized image."));
            reader.onerror = () => reject(new Error("Could not read the optimized image."));
            reader.readAsDataURL(blob);
          });
        }
      }

      if (width === 1 && height === 1) break;
      width = Math.max(1, Math.floor(width * 0.75));
      height = Math.max(1, Math.floor(height * 0.75));
    }

    throw new Error(`Could not optimize "${file.name}" for browser storage.`);
  } finally {
    bitmap.close();
  }
}
