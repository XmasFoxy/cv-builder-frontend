"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import type { ReactNode } from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { CvPreviewDocumentData } from "./cv-preview-model";

export function CvPreviewDocument({ cv, action }: { cv: CvPreviewDocumentData; action?: ReactNode }) {
  const t = useTranslation();
  return (
    <article className="cv-preview" data-cv-preview-document>
      <style>{previewStyles}</style>
      <header className="cv-preview-header">
        <div>
          <h2>{cv.employee}</h2>
          <p className="cv-preview-position">{cv.position}</p>
        </div>
        {action}
      </header>

      <div className="cv-preview-columns">
        <section aria-label={t("General information")} className="cv-preview-stack">
          <PreviewField label={t("Education")}>{cv.education}</PreviewField>
          {cv.languages.length > 0 && (
            <PreviewField label={t("Language proficiency")}>
              <ul className="cv-preview-plain-list">
                {cv.languages.map(({ name, proficiency }) => <li key={name}>{name} — {t(proficiency)}</li>)}
              </ul>
            </PreviewField>
          )}
          {cv.domains.length > 0 && <PreviewField label={t("Domains")}>{cv.domains.join(", ")}</PreviewField>}
        </section>

        <section aria-label={t("Summary and skills")} className="cv-preview-stack">
          <PreviewField label={cv.name}>{cv.description}</PreviewField>
          {cv.skillGroups.map(({ id, name, skills }) => (
            <PreviewField key={id ?? ""} label={id ? name : t(name)}>{skills.map((skill) => skill.name).join(", ")}</PreviewField>
          ))}
        </section>
      </div>

      {cv.projects.length > 0 && (
        <section className="cv-preview-section">
          <h3><LocalizedText message="Projects" /></h3>
          {cv.projects.map((project) => (
            <section key={project.id} aria-label={project.name} className="cv-preview-columns">
              <div className="cv-preview-stack">
                <h4 className="cv-preview-project-name">{project.name}</h4>
                <p>{project.description}</p>
              </div>
              <div className="cv-preview-stack">
                {project.roles.length > 0 && <PreviewField label={t("Project roles")}>{project.roles.join(", ")}</PreviewField>}
                <PreviewField label={t("Period")}>{project.period.replace(/Present$/, t("Present"))}</PreviewField>
                {project.responsibilities.length > 0 && (
                  <PreviewField label={t("Responsibilities")}>
                    <ul className="cv-preview-responsibilities">
                      {project.responsibilities.map((value, index) => <li key={index}>{value}</li>)}
                    </ul>
                  </PreviewField>
                )}
                <PreviewField label={t("Environment")}>{project.environment.join(", ") || "—"}</PreviewField>
              </div>
            </section>
          ))}
        </section>
      )}

      {cv.skillGroups.length > 0 && (
        <section className="cv-preview-section">
          <h3 id="cv-professional-skills"><LocalizedText message="Professional skills" /></h3>
          <p id="cv-skill-calculation" className="cv-preview-skill-explanation">
            <LocalizedText message="Experience counts full years from the first matching project's start date. Last used is the latest end year, or the current year for ongoing projects. A skill's cells stay blank if no project in this CV lists it in Environment." />
          </p>
          <Table aria-labelledby="cv-professional-skills" aria-describedby="cv-skill-calculation" className="cv-preview-skills">
            <TableHeader>
              <TableRow>
                <TableHead scope="col"><LocalizedText message="Skills category" /></TableHead>
                <TableHead scope="col"><LocalizedText message="Skill" /></TableHead>
                <TableHead scope="col"><LocalizedText message="Experience in years" /></TableHead>
                <TableHead scope="col"><LocalizedText message="Last used" /></TableHead>
              </TableRow>
            </TableHeader>
            {cv.skillGroups.map(({ id, name, skills }) => (
              <TableBody key={id ?? ""}>
                {skills.map((skill, index) => (
                  <TableRow key={skill.name}>
                    {index === 0 && <TableHead scope="rowgroup" rowSpan={skills.length}>{id ? name : t(name)}</TableHead>}
                    <TableCell>{skill.name}</TableCell>
                    <TableCell>{skill.years ?? ""}</TableCell>
                    <TableCell>{skill.lastUsed ?? ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            ))}
          </Table>
        </section>
      )}
    </article>
  );
}

function PreviewField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="cv-preview-field">
      <h4>{label}</h4>
      {typeof children === "string" ? <p>{children}</p> : children}
    </div>
  );
}

// The preview and the standalone print document use the same markup and stylesheet.
const previewStyles = `
  .cv-preview {
    --cv-accent: #b31f24;
    --dashboard-accent: var(--cv-accent);
    --dashboard-hover: #eaeaec;
    background-color: #fff;
    color-scheme: light;
    container-type: inline-size;
    color: #292929;
    font-size: 1rem;
    line-height: 1.5;
    overflow-wrap: anywhere;
    padding: clamp(1rem, 3vw, 2rem);
  }
  .cv-preview :is(h2, h3, h4, p, ul) { margin: 0; }
  .cv-preview h2, .cv-preview h3 { font-size: 2.125em; line-height: 1.2; font-weight: 400; }
  .cv-preview h4 { font-size: 1em; font-weight: 600; }
  .cv-preview p, .cv-preview li { white-space: pre-wrap; }
  .cv-preview-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 2rem;
  }
  .cv-preview-position, .cv-preview-project-name { text-transform: uppercase; }
  .cv-preview-columns { display: grid; grid-template-columns: minmax(0, 31%) minmax(0, 1fr); }
  .cv-preview-columns > :first-child { padding: 1rem 1.5rem 0 0; }
  .cv-preview-columns > :last-child { padding: 1rem 0 0 1.5rem; border-left: 1px solid var(--cv-accent); }
  .cv-preview-stack > * + * { margin-top: 1rem; }
  .cv-preview-field h4, .cv-preview .cv-preview-project-name { margin-bottom: .5rem; }
  .cv-preview .cv-preview-project-name + p { margin-top: 0; }
  .cv-preview-plain-list { padding: 0; list-style: none; }
  .cv-preview-responsibilities { padding-left: 1.25em; list-style: disc; }
  .cv-preview-section { margin-top: 3rem; }
  .cv-preview-section > h3 { margin-bottom: 2rem; }
  .cv-preview .cv-preview-skill-explanation { margin-bottom: 1rem; font-size: .875em; opacity: .85; }
  .cv-preview-section > .cv-preview-columns + .cv-preview-columns { margin-top: 2rem; }
  .cv-preview-project-name, .cv-preview-skills th[scope="rowgroup"] { color: var(--cv-accent); }
  .cv-preview-skills { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .875em; }
  .cv-preview-skills :is(td, th) { padding: .625em .875em; text-align: left; vertical-align: top; white-space: normal; }
  .cv-preview-skills th[scope="col"] { border-bottom: 1px solid var(--cv-accent); color: inherit; text-transform: uppercase; }
  .cv-preview-skills th[scope="col"]:first-child { width: 28%; }
  .cv-preview-skills th[scope="col"]:nth-child(3) { width: 16%; }
  .cv-preview-skills th[scope="col"]:nth-child(4) { width: 15%; }
  .cv-preview-skills :is(td, th):nth-last-child(-n+2) { text-align: center; }
  .cv-preview-skills tbody tr { border: 0; }
  .cv-preview-skills tbody { border-bottom: 1px solid var(--cv-divider, #aaa); }
  @container (max-width: 30rem) {
    .cv-preview-columns { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .cv-preview-columns > :first-child { padding: 0; }
    .cv-preview-columns > :last-child { padding: 1rem 0 0; border-left: 0; border-top: 1px solid var(--cv-accent); }
  }
  @media print {
    body.cv-preview-print { margin: 0; font-family: Arial, sans-serif; }
    .cv-preview { container-type: normal; font-size: 10.5pt; padding: 0; print-color-adjust: exact; }
    .cv-preview-header { margin-bottom: 12pt; }
    .cv-preview-section { margin-top: 23pt; }
    .cv-preview-section > h3 { margin-bottom: 9pt; }
    .cv-preview-skill-explanation { display: none; }
    .cv-preview-section > .cv-preview-columns { break-inside: avoid; }
    .cv-preview :is(h2, h3, h4) { break-after: avoid; }
    .cv-preview-skills tr { break-inside: avoid; }
  }
`;
