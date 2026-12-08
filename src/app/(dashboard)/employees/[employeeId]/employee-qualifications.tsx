"use client";

import { LocalizedText, useTranslation } from "@/components/providers/language-provider";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { RetryButton } from "@/components/layout/retry-button";
import { groupSkills, LevelIndicator, masteryLevels } from "@/components/layout/skill-presentation";
import { Button } from "@/components/ui/button";

import type { QualificationKind } from "./qualification-actions";
import { QualificationDialog, type QualificationLevel, type QualificationOption } from "./qualification-dialog";
import type { EmployeeLanguage, EmployeeSkill, SkillCategory, SkillOption } from "./employee-profile-data";
import { languageProficiencies, skillMasteryLabels } from "./qualification-levels";

type Indicator = (typeof masteryLevels)[EmployeeSkill["mastery"]];

const proficiencyLevels = {
  A1: { ...masteryLevels.Novice, width: "14%" },
  A2: { ...masteryLevels.Advanced, width: "29%" },
  B1: { ...masteryLevels.Advanced, width: "43%" },
  B2: { ...masteryLevels.Competent, width: "57%" },
  C1: { ...masteryLevels.Proficient, width: "71%" },
  C2: { ...masteryLevels.Proficient, width: "86%" },
  Native: masteryLevels.Expert,
} satisfies Record<EmployeeLanguage["proficiency"], Indicator>;

const languageLevels = languageProficiencies.map((level) => ({ value: level, label: level }));
const profileMastery = Object.entries(skillMasteryLabels).map(([value, label]) => ({ value, label }));
const standaloneMastery = Object.keys(skillMasteryLabels).map((value) => ({ value, label: value }));

type QualificationItem = { name: string; level: string; categoryId?: string | null };
type QualificationGroup = { id: string; name: string; items: QualificationItem[] };
type Surface = { name?: string; userId?: string };

export function EmployeeSkills({ skills, categories, catalog, ...surface }: Surface & {
  skills: EmployeeSkill[];
  categories: SkillCategory[];
  catalog?: SkillOption[] | null;
}) {
  const groups = groupSkills(skills, categories).map(({ id, name, items }) => ({
    id: id ?? "uncategorized",
    name,
    items: items.map(({ name, mastery, categoryId }) => ({ name, level: mastery, categoryId })),
  }));
  return (
    <Qualifications {...surface} kind="skill" groups={groups}
      catalog={catalog?.map(({ id, name, category }) => ({ id, name, categoryId: category.id })) ?? (catalog === null ? null : undefined)}
      indicator={masteryLevels} levels={surface.name === undefined ? standaloneMastery : profileMastery} />
  );
}

export function EmployeeLanguages({ languages, ...props }: Surface & {
  languages: EmployeeLanguage[];
  catalog?: QualificationOption[] | null;
}) {
  const items = languages.map(({ name, proficiency }) => ({ name, level: proficiency }));
  return (
    <Qualifications {...props} kind="language" indicator={proficiencyLevels} levels={languageLevels}
      groups={[{ id: "current-languages", name: "Current Languages", items }]} />
  );
}

const itemClass = "h-auto min-h-12 w-full items-start justify-start gap-4 rounded-full px-4 py-2 text-left text-base font-normal whitespace-normal text-(--dashboard-muted) aria-pressed:bg-(--dashboard-accent-soft) aria-pressed:text-(--dashboard-accent-soft-text)";
const toolClass = "h-11 gap-3 px-4 uppercase";
const selectionAction = "h-12 min-w-32 rounded-full px-5 uppercase @lg:min-w-40";

function Qualifications({ kind, name, userId, groups, catalog, indicator, levels }: Surface & {
  kind: QualificationKind;
  groups: QualificationGroup[];
  catalog?: QualificationOption[] | null;
  indicator: Record<string, Indicator>;
  levels: QualificationLevel[];
}) {
  const t = useTranslation();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const firstItem = useRef<HTMLButtonElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const headingId = useId();
  const items = groups.flatMap((group) => group.items);
  const names = new Set(items.map((item) => item.name));
  const options = catalog?.filter((option) => !names.has(option.name));
  const selectedNames = selected.filter((name) => names.has(name));
  const standalone = name === undefined;
  const levelLabels = new Map(levels.map(({ value, label }) => [value, label]));
  const label = kind === "skill" ? "Skills" : "Languages";
  const removeLabel = t(standalone && kind === "skill" ? "Delete" : "Remove");

  useEffect(() => {
    if (selecting) firstItem.current?.focus();
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      const trigger = removeButton.current;
      if (trigger && !trigger.disabled) trigger.focus();
      else toolbar.current?.focus();
    }
  }, [selecting]);

  function exitSelection() {
    restoreFocus.current = true;
    setSelecting(false);
    setSelected([]);
  }

  return (
    <div className="mx-auto max-w-[852px] space-y-8 pt-8">
      {!standalone && <h1 className="sr-only">{t("{section} for {name}", { section: t(label), name })}</h1>}
      {kind === "skill" && items.length === 0 && <p className="text-(--dashboard-muted)"><LocalizedText message="No skills added yet" /></p>}
      {groups.map((group) => {
        const header = `${headingId}-${group.id}`;
        return (
          <section key={group.id} aria-labelledby={header}>
            <h2 id={header}>{group.id === "current-languages" || group.id === "uncategorized" ? t(group.name) : group.name}</h2>
            {group.items.length === 0 ? <p className="mt-4 text-(--dashboard-muted)"><LocalizedText message="No languages added yet" /></p> : (
              <ul role="list" className="mt-4 grid gap-x-4 @lg:grid-cols-2 @4xl:grid-cols-3">
                {group.items.map((item) => {
                  const pressed = selectedNames.includes(item.name);
                  const contents = (
                    <>
                      <LevelIndicator level={pressed ? { width: "100%", color: "currentColor", track: "transparent" } : indicator[item.level]} muted={pressed} />
                      <span className="min-w-0 wrap-anywhere">
                        <span className="block">{item.name}</span>{" "}
                        <span className="block text-xs">{t(levelLabels.get(item.level) ?? item.level)}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={item.name} className="min-w-0">
                      {!userId ? <div className={`flex ${itemClass}`}>{contents}</div> : selecting ? (
                        <Button variant="ghost" aria-pressed={pressed} className={itemClass}
                          ref={item === items[0] ? firstItem : undefined}
                          onClick={() => setSelected((prior) => pressed ? prior.filter((name) => name !== item.name) : [...prior, item.name])}>
                          {contents}
                        </Button>
                      ) : (
                        <QualificationDialog userId={userId} kind={kind} standalone={standalone} levels={levels}
                          intent={{ action: "update", ...item }}
                          trigger={<Button variant="ghost" className={itemClass}>{contents}</Button>}
                          onSaved={() => setAnnouncement(t("{name} updated", { name: item.name }))} />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      {userId && catalog === null && (
        <div><p role="alert">{t(`Failed to load the ${kind} catalog`)}</p><RetryButton /></div>
      )}
      {userId && (
        <div ref={toolbar} tabIndex={-1} className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 pt-4">
          {selecting ? (
            <>
              <Button variant="outline" className={`${selectionAction} border-current bg-transparent text-(--dashboard-muted) dark:border-current dark:bg-transparent`} onClick={exitSelection}><LocalizedText message="Cancel" /></Button>
              <QualificationDialog userId={userId} kind={kind} standalone={standalone} levels={levels}
                intent={{ action: "remove", names: selectedNames }}
                trigger={<Button disabled={selectedNames.length === 0} className={`${selectionAction} bg-[#b51f24] text-white hover:bg-[#95191d]`}
                  aria-label={`${removeLabel} (${selectedNames.length})`}>
                  {removeLabel}
                  <span aria-hidden="true" className="inline-flex min-w-4 items-center justify-center rounded-full bg-white px-1 text-xs text-[#b51f24]">{selectedNames.length}</span>
                </Button>}
                onSaved={() => {
                  setAnnouncement(t(`{count} ${kind}${selectedNames.length === 1 ? "" : "s"} removed`, { count: selectedNames.length }));
                  exitSelection();
                }} />
            </>
          ) : (
            <>
              {options && (
                <QualificationDialog userId={userId} kind={kind} standalone={standalone} levels={levels}
                  intent={{ action: "add", options }}
                  trigger={<Button variant="ghost" className={`${toolClass} text-(--dashboard-muted)`}>
                    <Plus aria-hidden="true" /> {t(`Add ${kind}`)}
                  </Button>}
                  onSaved={() => setAnnouncement(t(kind === "skill" ? "Skill added" : "Language added"))} />
              )}
              <Button ref={removeButton} variant="ghost" disabled={items.length === 0} className={`${toolClass} text-(--dashboard-accent)`}
                onClick={() => { setSelecting(true); setAnnouncement(t(`Select ${kind}s to remove`)); }}>
                <Trash2 aria-hidden="true" /> {t(`Remove ${kind}s`)}
              </Button>
            </>
          )}
        </div>
      )}
      {userId && <p role="status" className="sr-only">{announcement}</p>}
    </div>
  );
}
