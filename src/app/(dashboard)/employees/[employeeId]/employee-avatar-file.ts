const maxAvatarSize = 5 * 1024 * 1024;
// Base64 expands by a third and the GraphQL JSON must fit the API’s 500 KiB body limit.
export const maxAvatarUploadSize = 375_000;
const avatarTypes = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
} as const;

export type AvatarMimeType = (typeof avatarTypes)[keyof typeof avatarTypes];

export const avatarFileAccept = ".png,.jpg,.jpeg,.gif,image/png,image/jpeg,image/gif";
export const avatarFileErrors = {
  tooLarge: "File size must not exceed 5 MB.",
  invalidImage: "Choose a valid PNG, JPG, JPEG or GIF image.",
};

export function validateAvatarFile(file: File) {
  if (file.size > maxAvatarSize) return { error: "tooLarge" } as const;

  const extension = /\.(png|jpe?g|gif)$/i.exec(file.name)?.[1].toLowerCase();
  const type = extension ? avatarTypes[extension as keyof typeof avatarTypes] : undefined;
  if (!file.size || !type || (file.type && file.type !== type)) return { error: "invalidImage" } as const;
  return { type };
}

export function hasAvatarSignature(bytes: Uint8Array, type: AvatarMimeType) {
  const signatures = {
    "image/png": [[137, 80, 78, 71, 13, 10, 26, 10]],
    "image/jpeg": [[255, 216, 255]],
    "image/gif": [[71, 73, 70, 56, 55, 97], [71, 73, 70, 56, 57, 97]],
  };
  return signatures[type].some((signature) => signature.every((byte, index) => bytes[index] === byte));
}
