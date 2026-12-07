import Link from "next/link";

import { LocalizedText } from "@/components/providers/language-provider";
import { RetryButton } from "@/components/layout/retry-button";

import { CvDetailsFrame } from "./cv-details-frame";
import { CvExportButton } from "./cv-export-button";
import { getCvPreview } from "./cv-preview-data";
import { CvPreviewDocument } from "./cv-preview-document";
import type { CvPreviewMissingData } from "./cv-preview-model";
import { cvDetailsHref, cvPdfHref, cvPreviewHref, type CvsQuery } from "./cvs-url";

export async function CvPreviewContent({ cvId, query }: { cvId: string; query: CvsQuery }) {
  const cv = await getCvPreview(cvId, cvPreviewHref(cvId, query));
  return (
    <CvDetailsFrame cvId={cvId} query={query} name={cv?.name} tab="Preview">
      {cv?.status === "ready" ? <CvPreviewDocument cv={cv} action={<CvExportButton href={cvPdfHref(cvId, query)} />} /> : (
        <div>
          <CvExportButton />
          {cv ? <MissingPreviewFields missing={cv.missing} detailsHref={cvDetailsHref(cvId, query)} /> : (
            <>
              <p role="alert"><LocalizedText message="Failed to load CV preview." /></p>
              <RetryButton />
            </>
          )}
        </div>
      )}
    </CvDetailsFrame>
  );
}

function MissingPreviewFields({ missing, detailsHref }: { missing: CvPreviewMissingData; detailsHref: string }) {
  const groups = [
    { fields: missing.details, href: detailsHref, action: "Edit CV details" },
    { fields: missing.profile, href: "/profile", action: "Edit my profile" },
  ];

  return (
    <div className="mt-4 max-w-xl space-y-4 rounded-xl border bg-popover p-5 text-popover-foreground">
      <p role="status" className="font-semibold"><LocalizedText message="CV preview is not available." /></p>
      <p className="text-sm"><LocalizedText message="Fill in these fields to preview and export your CV." /></p>
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.filter(({ fields }) => fields.length > 0).map(({ fields, href, action }) => (
          <div key={href} className="space-y-2">
            <ul className="ml-5 list-disc text-sm">
              {fields.map((field) => <li key={field}><LocalizedText message={field} /></li>)}
            </ul>
            <Link href={href} prefetch={false} className="inline-block rounded-sm text-sm font-medium text-(--dashboard-accent) underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">
              <LocalizedText message={action} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CvPreviewLoading() {
  return (
    <div role="status">
      <CvExportButton />
      <p><LocalizedText message="Loading CV preview…" /></p>
      <div aria-hidden="true" className="mt-6 space-y-4 motion-safe:animate-pulse">
        <div className="h-8 w-1/3 bg-muted" />
        <div className="h-32 bg-muted" />
      </div>
    </div>
  );
}
