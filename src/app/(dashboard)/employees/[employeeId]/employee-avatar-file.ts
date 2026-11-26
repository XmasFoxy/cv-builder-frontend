const maxAvatarSize = 5 * 1024 * 1024;
const avatarTypes = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
};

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
