"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { groupSkills, LevelIndicator, masteryLevels, qualificationButtons, qualificationItemClass } from "@/components/layout/skill-presentation";
import { Button } from "@/components/ui/button";

import type { EmployeeSkill, SkillCategory } from "../employees/[employeeId]/employee-profile-data";
import { skillMasteryLabels } from "../employees/[employeeId]/qualification-levels";
import { CvSkillDialog } from "./cv-skill-dialog";

export function CvSkills({ cvId, skills, ownerSkills, categories }: {
  cvId: string;
  skills: EmployeeSkill[];
  ownerSkills: EmployeeSkill[];
  categories: SkillCategory[];
}) {
  const t = useTranslation();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const toolbar = useRef<HTMLDivElement>(null);
  const firstSkill = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const groups = groupSkills(skills, categories);
  const names = new Set(skills.map(({ name }) => name));
  const options = ownerSkills.filter(({ name }) => !names.has(name));
  const selectedNames = selected.filter((name) => names.has(name));

  useEffect(() => {
    if (selecting) firstSkill.current?.focus();
  }, [selecting]);

  function exitSelection() {
    setSelecting(false);
    setSelected([]);
    toolbar.current?.focus();
  }

  return (
    <div className="space-y-8 pt-4">
      {skills.length === 0 && <p className="text-muted-foreground"><LocalizedText message="No skills added yet" /></p>}
      {groups.map(({ id, name, items }) => {
        const header = `${headingId}-${id ?? "uncategorized"}`;
        return (
          <section key={id ?? "uncategorized"} aria-labelledby={header}>
            <h2 id={header} className="text-base">{id ? name : t(name)}</h2>
            <ul role="list" className="mt-4 grid gap-x-4 gap-y-1 @lg:grid-cols-2 @4xl:grid-cols-3">
              {items.map((skill) => {
                const pressed = selectedNames.includes(skill.name);
                const contents = (
                  <>
                    <LevelIndicator level={masteryLevels[skill.mastery]} muted={pressed} />
                    <span className="min-w-0 wrap-anywhere">
                      <span className="block">{skill.name}</span>{" "}
                      <span className="block text-xs">{t(skillMasteryLabels[skill.mastery])}</span>
                    </span>
                  </>
                );
                return (
                  <li key={skill.name} className="min-w-0">
                    {selecting ? (
                      <Button variant="ghost" aria-pressed={pressed} className={qualificationItemClass}
                        ref={skill === groups[0]?.items[0] ? firstSkill : undefined}
                        onClick={() => setSelected((prior) => pressed ? prior.filter((name) => name !== skill.name) : [...prior, skill.name])}>
                        {contents}
                      </Button>
                    ) : (
                      <CvSkillDialog cvId={cvId} intent={{ action: "update", skill }}
                        trigger={<Button variant="ghost" className={qualificationItemClass}>{contents}</Button>}
                        onSaved={() => setAnnouncement(t("{name} updated", { name: skill.name }))} />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <div ref={toolbar} tabIndex={-1} className="mt-12 flex flex-wrap items-center justify-end gap-x-6 gap-y-2">
        {selecting ? (
          <>
            <Button variant="outline" className={qualificationButtons.neutral} onClick={exitSelection}><LocalizedText message="Cancel" /></Button>
            <CvSkillDialog cvId={cvId} intent={{ action: "remove", names: selectedNames }}
              trigger={<Button disabled={selectedNames.length === 0} className={qualificationButtons.primary}
                aria-label={t("Remove ({count})", { count: selectedNames.length })}>
                <LocalizedText message="Remove" />
                <span aria-hidden="true" className="inline-flex min-w-4 items-center justify-center rounded-full bg-white px-1 text-xs text-[#b51f24]">{selectedNames.length}</span>
              </Button>}
              onSaved={() => {
                setAnnouncement(t(selectedNames.length === 1 ? "{count} skill removed" : "{count} skills removed", { count: selectedNames.length }));
                exitSelection();
              }} />
          </>
        ) : (
          <>
            <CvSkillDialog cvId={cvId} intent={{ action: "add", options }}
              trigger={<Button variant="outline" className={qualificationButtons.neutral}>
                <Plus aria-hidden="true" /> <LocalizedText message="Add skill" />
              </Button>}
              onSaved={() => setAnnouncement(t("Skill added"))} />
            <Button variant="outline" disabled={skills.length === 0} className={qualificationButtons.remove}
              onClick={() => { setSelecting(true); setAnnouncement(t("Select skills to remove")); }}>
              <Trash2 aria-hidden="true" /> <LocalizedText message="Remove skills" />
            </Button>
          </>
        )}
      </div>
      <p role="status" className="sr-only">{announcement}</p>
    </div>
  );
}
