import type { EmployeeSkill, SkillCategory } from "@/app/(dashboard)/employees/[employeeId]/employee-profile-data";

export const masteryLevels = {
  Novice: { width: "20%", color: "#757575", track: "#cecece" },
  Advanced: { width: "40%", color: "#087bb4", track: "#b0d8eb" },
  Competent: { width: "60%", color: "#39793e", track: "#bbd4bb" },
  Proficient: { width: "80%", color: "#a96800", track: "#f3d895" },
  Expert: { width: "100%", color: "#bf3639", track: "#efc3c4" },
} satisfies Record<EmployeeSkill["mastery"], { width: string; color: string; track: string }>;

export const qualificationItemClass = "h-auto min-h-12 w-full items-start justify-start gap-4 rounded-full px-4 py-2 text-left text-base font-normal whitespace-normal text-(--dashboard-muted) aria-pressed:bg-(--dashboard-accent-soft) aria-pressed:text-(--dashboard-accent-soft-text) aria-pressed:hover:bg-(--dashboard-accent-soft) aria-pressed:hover:text-(--dashboard-accent-soft-text) dark:aria-pressed:hover:bg-(--dashboard-accent-soft)";

const pill = "h-12 min-w-32 gap-2 rounded-full px-5 uppercase @lg:min-w-40";
const outline = "border-current bg-transparent dark:border-current dark:bg-transparent";
export const qualificationButtons = {
  neutral: `${pill} ${outline} text-(--dashboard-muted) hover:bg-(--dashboard-hover) dark:hover:bg-(--dashboard-hover)`,
  remove: `${pill} ${outline} text-(--dashboard-accent) hover:bg-(--dashboard-accent-soft) hover:text-(--dashboard-accent-soft-text) dark:hover:bg-(--dashboard-accent-soft)`,
  primary: `${pill} bg-[#b51f24] text-white hover:bg-[#95191d]`,
};

export function LevelIndicator({ level, muted }: { level: (typeof masteryLevels)[EmployeeSkill["mastery"]]; muted?: boolean }) {
  return (
    <span aria-hidden="true" data-muted={muted || undefined} className="mt-2.5 h-1 w-14 shrink-0 data-muted:opacity-35 @lg:w-20" style={{ backgroundColor: muted ? "transparent" : level.track }}>
      <span className="block h-full" style={{ width: muted ? "100%" : level.width, backgroundColor: muted ? "currentColor" : level.color }} />
    </span>
  );
}

export function groupSkills(skills: EmployeeSkill[], categories: SkillCategory[]) {
  const byCategory = new Map<string | null, EmployeeSkill[]>();
  const categoriesById = new Set(categories.map(({ id }) => id));
  for (const skill of skills) {
    const category = skill.categoryId && categoriesById.has(skill.categoryId) ? skill.categoryId : null;
    const items = byCategory.get(category) ?? [];
    items.push(skill);
    byCategory.set(category, items);
  }

  const groups = [...categories].sort((a, b) => a.order - b.order);
  return [...groups, { id: null, name: "Uncategorized" }].flatMap(({ id, name }) => {
    const items = byCategory.get(id);
    return items ? [{ id, name, items }] : [];
  });
}
