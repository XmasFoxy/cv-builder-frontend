"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { useId, useRef, useState, type FormEvent, type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { changeQualification, type QualificationChange, type QualificationKind } from "./qualification-actions";

export type QualificationOption = { id: string; name: string; categoryId?: string | null };
export type QualificationLevel = { value: string; label: string };

type Intent =
  | { action: "add"; options: QualificationOption[] }
  | { action: "update"; name: string; level: string; categoryId?: string | null }
  | { action: "remove"; names: string[] };

export function QualificationDialog({ userId, kind, standalone, intent, levels, trigger, onSaved }: {
  userId: string;
  kind: QualificationKind;
  standalone?: boolean;
  intent: Intent;
  levels: QualificationLevel[];
  trigger: ReactElement;
  onSaved: () => void;
}) {
  const t = useTranslation();
  const id = useId();
  const submitting = useRef(false);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<QualificationOption>();
  const [level, setLevel] = useState("");
  const [touched, setTouched] = useState({ item: false, level: false });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const { action } = intent;
  const label = kind === "skill" ? "Skill" : "Language";
  const levelLabel = kind === "skill" ? "Skill Mastery" : "Language Proficiency";
  const editing = intent.action === "update";
  const removing = intent.action === "remove";
  const validLevel = levels.some(({ value }) => value === level);
  const missingItem = intent.action === "add" && touched.item && !selected;
  const missingLevel = touched.level && !validLevel;
  const count = removing ? intent.names.length : 0;
  const title = removing
    ? `Remove ${kind}${standalone ? "" : "s"}`
    : action === "add"
      ? `Add ${kind}`
      : `${standalone && kind === "language" ? "Edit" : "Update"} ${kind}`;
  const submitLabel = removing ? "Confirm" : action === "add" ? "Add" : standalone && kind === "skill" ? "Update" : "Save";

  function onOpenChange(nextOpen: boolean) {
    if (submitting.current) return;
    if (nextOpen) {
      setSelected(undefined);
      setLevel(editing ? intent.level : "");
      setTouched({ item: false, level: false });
      setMessage("");
    }
    setOpen(nextOpen);
  }

  const item = editing ? intent : selected;
  const change: QualificationChange | undefined = removing
    ? count > 0 ? { action: intent.action, names: intent.names } : undefined
    : item && validLevel ? { action: intent.action, name: item.name, categoryId: item.categoryId, level } : undefined;
  const failure = `Failed to ${action} ${kind}${removing ? "s" : ""}. Please try again.`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!change || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setMessage("");
    try {
      const status = await changeQualification(userId, kind, change);
      if (status === "saved") {
        setOpen(false);
        onSaved();
      } else if (status === "duplicate") {
        setMessage(`This ${kind} has already been added.`);
      } else if (status === "expired") {
        setMessage("Your session has expired. Sign in to continue.");
      } else if (status === "forbidden") {
        setMessage("You can only edit your own profile.");
      } else if (status === "missing") {
        setMessage(`This ${kind} is no longer on your profile.`);
      } else {
        setMessage(failure);
      }
    } catch {
      setMessage(failure);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={!pending}
        overlayClassName="bg-black/55 supports-backdrop-filter:backdrop-blur-none dark:bg-black/35"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-none bg-(--dashboard-background) p-6 [font-family:var(--font-geist-sans),sans-serif] sm:max-w-[38rem] dark:bg-[#414141]">
        <DialogTitle className="pr-8 text-xl">{t(title)}</DialogTitle>
        {removing && (
          <DialogDescription>{t(`Are you sure you want to remove {count} ${kind}${count === 1 ? "" : "s"}?`, { count })}</DialogDescription>
        )}
        <form onSubmit={submit} noValidate aria-busy={pending} className="grid gap-4">
          {intent.action === "add" && intent.options.length === 0 && (
            <p role="status" className="text-muted-foreground">{t(`No more ${kind}s available.`)}</p>
          )}
          {!removing && (
            <>
              <div className="grid gap-1.5">
                <label htmlFor={`${id}-item`} className="font-medium">{t(label)}</label>
                <NativeSelect id={`${id}-item`} required disabled={pending || editing}
                  value={editing ? intent.name : selected?.id ?? ""}
                  onChange={(event) => {
                    if (intent.action === "add") {
                      const value = event.target.value;
                      setSelected(intent.options.find((option) => option.id === value));
                      setMessage("");
                    }
                  }}
                  onBlur={() => setTouched((prior) => ({ ...prior, item: true }))}
                  aria-invalid={missingItem} aria-describedby={missingItem ? `${id}-item-error` : undefined}
                  className="w-full has-[select:disabled]:cursor-not-allowed has-[select:disabled]:opacity-100 [&>select]:h-12 [&>select]:rounded-none [&>select:disabled]:bg-(--dashboard-active) [&>select:disabled]:text-(--dashboard-muted) dark:[&>select:disabled]:bg-[#575757]">
                  {editing ? <NativeSelectOption value={intent.name}>{intent.name}</NativeSelectOption> : (
                    <>
                      <NativeSelectOption value="">{t(`Select ${kind}`)}</NativeSelectOption>
                      {intent.options.map(({ id: optionId, name }) => (
                        <NativeSelectOption key={optionId} value={optionId}>{name}</NativeSelectOption>
                      ))}
                    </>
                  )}
                </NativeSelect>
                {missingItem && <p id={`${id}-item-error`} className="text-sm text-destructive">{t(`${label} is required`)}</p>}
              </div>
              <div className="grid gap-1.5">
                <label htmlFor={`${id}-level`} className="font-medium">{t(levelLabel)}</label>
                <NativeSelect id={`${id}-level`} required disabled={pending} value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  onBlur={() => setTouched((prior) => ({ ...prior, level: true }))}
                  aria-invalid={missingLevel} aria-describedby={missingLevel ? `${id}-level-error` : undefined}
                  className="w-full [&>select]:h-12 [&>select]:rounded-none">
                  <NativeSelectOption value="">{t(`Select ${levelLabel.toLowerCase()}`)}</NativeSelectOption>
                  {levels.map(({ value, label }) => <NativeSelectOption key={value} value={value}>{t(label)}</NativeSelectOption>)}
                </NativeSelect>
                {missingLevel && <p id={`${id}-level-error`} className="text-sm text-destructive">{t(`${label} ${kind === "skill" ? "mastery" : "proficiency"} is required`)}</p>}
              </div>
            </>
          )}
          {message && <p role="alert" className="text-sm text-destructive">{t(message)}</p>}
          <DialogFooter className="m-0 flex-row flex-wrap justify-end gap-4 rounded-none border-0 bg-transparent p-0 pt-2">
            <DialogClose render={<Button variant="outline" disabled={pending} className="h-12 min-w-32 rounded-full border-current bg-transparent uppercase sm:min-w-40 dark:border-current dark:bg-transparent" />}><LocalizedText message="Cancel" /></DialogClose>
            <Button type="submit" disabled={!change || pending} className="h-12 min-w-32 rounded-full bg-[#b51f24] text-white uppercase hover:bg-[#95191d] sm:min-w-40">
              {t(pending ? "Saving…" : submitLabel)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
