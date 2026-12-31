import type { Lesson, Subject } from "./types";

/** Copia pública de un plan. "day" es el número de día de escuela, no una fecha. */
export type SharedLesson = { day: number; subject: string; color: number; title: string; description: string; materials: string; minutes: number };
export type SharedPlan = { ages: number[]; lessons: SharedLesson[] };

export const SITE = "homeseed.jelyx.app";

/** Solo pasa lo que otra familia necesita: sin nombres, notas, avance ni fechas. */
export function toShared(lessons: Lesson[], subjects: Subject[], ages: number[]): SharedPlan {
  const sorted = [...lessons].sort((a, b) => a.date.localeCompare(b.date) || a.position - b.position);
  const dates = [...new Set(sorted.map((l) => l.date))];
  return {
    ages: [...new Set(ages)].sort((a, b) => a - b),
    lessons: sorted.map((l) => {
      const s = subjects.find((x) => x.id === l.subject_id);
      return { day: dates.indexOf(l.date), subject: s?.name ?? "General", color: s?.color ?? 8, title: l.title, description: l.description, materials: l.materials, minutes: l.minutes };
    }),
  };
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, min: number, max: number, or: number) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v as number))) : or);

/** El contenido lo escribió otra persona: se revisa antes de mostrarlo o copiarlo. */
export function readShared(raw: unknown): SharedPlan | null {
  const x = raw as { ages?: unknown; lessons?: unknown } | null;
  if (!x || !Array.isArray(x.lessons)) return null;
  const lessons = x.lessons.slice(0, 500).filter((l) => l && typeof l === "object").map((l: Record<string, unknown>) => ({
    day: int(l.day, 0, 60, 0), subject: str(l.subject, 60) || "General", color: int(l.color, 0, 8, 8), title: str(l.title, 200),
    description: str(l.description, 4000), materials: str(l.materials, 1000), minutes: int(l.minutes, 5, 600, 30),
  })).filter((l) => l.title).sort((a, b) => a.day - b.day);
  if (!lessons.length) return null;
  return { lessons, ages: (Array.isArray(x.ages) ? x.ages : []).filter((n) => Number.isInteger(n) && n >= 2 && n <= 19).slice(0, 12) };
}

const list = (xs: string[]) => new Intl.ListFormat("es", { type: "conjunction" }).format(xs);
export const subjectsOf = (p: SharedPlan) => [...new Set(p.lessons.map((l) => l.subject))];
export const daysOf = (p: SharedPlan) => [...new Set(p.lessons.map((l) => l.day))];
export function describe(p: SharedPlan) {
  const days = daysOf(p).length, names = subjectsOf(p);
  return {
    title: `Plan de homeschool de ${days} ${days === 1 ? "día" : "días"}`,
    subjects: names.length > 5 ? `${names.slice(0, 5).join(", ")} y más` : list(names),
    ages: p.ages.length ? `Para ${list(p.ages.map(String))} años` : "",
  };
}
