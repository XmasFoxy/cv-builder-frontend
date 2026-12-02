"use client";

import { Plus } from "lucide-react";
import { useRef, useState } from "react";

import { LocalizedText } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { saveNewCv } from "./create-cv-form";
import { CvForm } from "./cv-form";

export function CreateCvDialog() {
  const trigger = useRef<HTMLButtonElement>(null);
  const submitting = useRef(false);
  const [open, setOpen] = useState(false);

  function changeOpen(nextOpen: boolean) {
    if (!submitting.current) setOpen(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        ref={trigger}
        render={<Button variant="ghost" className="ml-auto h-11 gap-2 px-4 text-destructive uppercase hover:text-destructive" />}
      >
        <Plus aria-hidden="true" /> <LocalizedText message="Create CV" />
      </DialogTrigger>
      <DialogContent
        finalFocus={trigger}
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 [font-family:var(--font-geist-sans),sans-serif] sm:max-w-xl"
      >
        <DialogTitle className="text-lg"><LocalizedText message="Create CV" /></DialogTitle>
        <CvForm
          onCancel={() => changeOpen(false)}
          onPendingChange={(pending) => { submitting.current = pending; }}
          onSave={(fields) => saveNewCv(fields, () => setOpen(false))}
        />
      </DialogContent>
    </Dialog>
  );
}
