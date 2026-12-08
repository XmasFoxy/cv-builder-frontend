import { maxAvatarUploadSize, type AvatarMimeType } from "./employee-avatar-file";

const maxAvatarDimension = 768;

export async function prepareAvatarUpload(file: File, type: AvatarMimeType): Promise<File | null> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) return null;

  try {
    if (file.size <= maxAvatarUploadSize) return file;

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return null;

    const outputType = type === "image/jpeg" ? "image/jpeg" : "image/png";
    const name = type === "image/gif" ? file.name.replace(/\.gif$/i, ".png") : file.name;
    const longestSide = Math.max(image.width, image.height);
    // Keep transparency and preserve small GIFs unchanged. Larger GIFs become a still PNG.
    for (let size = maxAvatarDimension; size >= 96; size = Math.floor(size * 0.75)) {
      const scale = Math.min(size / longestSide, 1);
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const encoded = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputType, 0.85));
      if (encoded && encoded.size <= maxAvatarUploadSize) {
        return new File([encoded], name, { type: outputType });
      }
    }
    return null;
  } finally {
    image.close();
  }
}
