"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { EllipsisVertical } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import { EditableCvForm } from "./cv-form";
import type { CvSummary } from "./cvs-data";
import type { CvDetailsDestination } from "./cvs-url";
import { deleteEmployeeCv } from "./manage-cv-actions";

export function CvRowActions({ cv, href }: { cv: CvSummary; href: CvDetailsDestination }) {
  const t = useTranslation();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  const editPending = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);

  async function deleteCv() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setMessage("");
    try {
      const status = await deleteEmployeeCv(cv.id);
      if (status === "deleted") setDeleteOpen(false);
      else if (status === "expired") setMessage("Your session has expired. Sign in to continue.");
      else if (status === "forbidden") setMessage("This CV is no longer available to you.");
      else setMessage("Failed to delete CV. Please try again.");
    } catch {
      setMessage("Failed to delete CV. Please try again.");
    } finally {
      pending.current = false;
      setDeleting(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger ref={trigger} aria-label={t("Actions for {name}", { name: cv.name })} render={<Button variant="ghost" size="icon" />}>
          <EllipsisVertical aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem nativeButton={false} render={<Link href={href} prefetch={false} />}><LocalizedText message="View" /></DropdownMenuItem>
          <DropdownMenuItem onClick={() => setEditOpen(true)}><LocalizedText message="Edit" /></DropdownMenuItem>
          <DropdownMenuItem className="text-destructive" onClick={() => { setMessage(""); setDeleteOpen(true); }}><LocalizedText message="Delete" /></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={editOpen} onOpenChange={(open) => { if (!editPending.current) setEditOpen(open); }}>
        <DialogContent finalFocus={trigger} showCloseButton={false}
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 [font-family:var(--font-geist-sans),sans-serif] sm:max-w-xl">
          <DialogTitle className="text-lg"><LocalizedText message="Update CV" /></DialogTitle>
          {editOpen && (
            <EditableCvForm cv={cv}
              onSaved={() => setEditOpen(false)}
              onCancel={() => setEditOpen(false)}
              onPendingChange={(submitting) => { editPending.current = submitting; }} />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={deleteOpen} onOpenChange={(open) => { if (!pending.current) setDeleteOpen(open); }}>
        <DialogContent finalFocus={trigger} showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogTitle><LocalizedText message="Delete CV" /></DialogTitle>
          <DialogDescription className="wrap-anywhere">{t("Are you sure you want to delete CV {name}?", { name: cv.name })}</DialogDescription>
          {message && <p role="alert" className="text-sm text-destructive">{t(message)}</p>}
          <DialogFooter className="flex-row justify-end">
            <DialogClose render={<Button variant="outline" disabled={deleting} className="uppercase" />}><LocalizedText message="Cancel" /></DialogClose>
            <Button onClick={deleteCv} disabled={deleting} className="bg-[#b51f24] text-white uppercase hover:bg-[#95191d]">
              {t(deleting ? "Deleting…" : "Confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
