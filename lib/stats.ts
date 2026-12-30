import type { Lesson, Subject } from "./types";
export const spent = (l: Lesson) => (l.done || l.actual_minutes ? (l.actual_minutes ?? l.minutes) : 0);
export function stats(lessons: Lesson[], subjects: Subject[]) {
  const done = lessons.filter((l) => l.done);
  const rows = [...subjects.map((s) => ({ id: s.id as string | null, name: s.name, color: s.color })), { id: null, name: "General", color: 8 }]
    .map((s) => { const ls = lessons.filter((l) => l.subject_id === s.id); return { ...s, total: ls.length, done: ls.filter((l) => l.done).length, planned: ls.reduce((a, l) => a + l.minutes, 0), minutes: ls.reduce((a, l) => a + spent(l), 0) }; })
    .filter((s) => s.total);
  return {
    rows, done: done.length, total: lessons.length, minutes: lessons.reduce((a, l) => a + spent(l), 0), planned: lessons.reduce((a, l) => a + l.minutes, 0),
    days: new Set(lessons.filter((l) => spent(l) > 0).map((l) => l.date)).size,
  };
}
