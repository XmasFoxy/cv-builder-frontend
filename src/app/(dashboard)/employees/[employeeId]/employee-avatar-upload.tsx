"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { Upload } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { EmployeeAvatar } from "../employee-avatar";
import { avatarFileAccept, avatarFileErrors, validateAvatarFile } from "./employee-avatar-file";
import { prepareAvatarUpload } from "./prepare-avatar-upload";
import { uploadEmployeeAvatar } from "./upload-employee-avatar";

const uploadErrors = {
  ...avatarFileErrors,
  expired: "Your session expired. Sign in again to upload an avatar.",
  forbidden: "You can only upload an avatar for your own profile.",
  unavailable: "Could not upload the avatar. Try again.",
};

export function EmployeeAvatarUpload({ userId, src, initials }: {
  userId: string;
  src: string | null;
  initials: string;
}) {
  const t = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const uploadInProgress = useRef(false);
  const descriptionId = useId();
  const errorId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [upload, setUpload] = useState<{ avatar: string; previousSrc: string | null }>();
  const [status, setStatus] = useState("");

  async function selectAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || uploadInProgress.current) return;

    setError("");
    setStatus("");
    const validation = validateAvatarFile(file);
    if (validation.error) {
      setError(avatarFileErrors[validation.error]);
      return;
    }

    uploadInProgress.current = true;
    setUploading(true);
    try {
      const prepared = await prepareAvatarUpload(file, validation.type);
      if (!prepared) {
        setError(avatarFileErrors.invalidImage);
        return;
      }

      const form = new FormData();
      form.set("avatar", prepared);
      const result = await uploadEmployeeAvatar(userId, form);
      if (typeof result === "object") {
        setUpload({ avatar: result.avatar, previousSrc: src });
        setStatus("Avatar updated.");
      } else {
        setError(uploadErrors[result]);
      }
    } catch {
      setError(uploadErrors.unavailable);
    } finally {
      uploadInProgress.current = false;
      setUploading(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-4 @lg:flex-row @lg:justify-center @lg:gap-16">
      <EmployeeAvatar
        src={upload?.previousSrc === src ? upload.avatar : src}
        initials={initials}
        className="aspect-square size-[120px] h-auto max-w-full shrink-0 text-[40px]"
      />
      <div className="min-w-0 max-w-full wrap-anywhere @lg:w-72 @lg:text-left">
        <input
          ref={input}
          type="file"
          accept={avatarFileAccept}
          aria-label={t("Choose avatar image")}
          hidden
          disabled={uploading}
          onChange={selectAvatar}
        />
        <Button
          type="button"
          variant="ghost"
          className="h-auto min-h-10 max-w-full gap-1.5 px-2 text-base whitespace-normal @lg:-ml-2 @lg:gap-3 @lg:text-xl"
          aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
          disabled={uploading}
          focusableWhenDisabled
          onClick={() => input.current?.click()}
        >
          <Upload aria-hidden="true" className="size-4 @lg:size-6" />
          <span className="min-w-0"><LocalizedText message="Upload avatar image" /></span>
        </Button>
        <p id={descriptionId} className="text-sm text-muted-foreground"><LocalizedText message="PNG, JPG, JPEG or GIF, up to 5 MB" /></p>
        <p role="status" className="text-sm empty:sr-only">{t(uploading ? "Uploading avatar…" : status)}</p>
        {error && <p id={errorId} role="alert" className="mt-1 text-sm text-destructive">{t(error)}</p>}
      </div>
    </div>
  );
}
