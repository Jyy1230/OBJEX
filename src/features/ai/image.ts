/** Photos stay in component memory. Strip metadata/re-encode locally before explicit submission. */
export async function prepareAIImage(file: File) {
  if (
    !/\.(jpe?g|png|webp)$/i.test(file.name) ||
    !["image/jpeg", "image/png", "image/webp", ""].includes(file.type) ||
    file.size > 10_000_000
  )
    throw new Error(
      "Choose a JPEG, PNG or WebP image up to 10 MB. Convert HEIC to JPEG first.",
    );
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.width * image.height > 24_000_000)
      throw new Error("Use an image under 24 megapixels.");
    const ratio = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * ratio);
    canvas.height = Math.round(image.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx)
      throw new Error(
        "Image processing unavailable. Paste specifications or continue manually.",
      );
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL("image/jpeg", 0.84);
    if (data.length > 1_300_000) data = canvas.toDataURL("image/jpeg", 0.65);
    if (data.length > 1_300_000)
      throw new Error(
        "Image remains too large. Crop the relevant room or specification table and retry.",
      );
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
