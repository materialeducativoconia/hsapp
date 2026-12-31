"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { supabase } from "./supabase";
import { nextSchoolDay } from "./dates";
import { nextColor, writePlan, type PlanInput } from "./plan";
import { daysOf, subjectsOf, type SharedPlan } from "./share";
import type { Child, Entry, Family, Lesson, Plan, Subject } from "./types";

type Rows = { children: Child; subjects: Subject; plans: Plan; lessons: Lesson; journal: Entry };
type Table = keyof Rows;
type Data = { family: Family; user: { anonymous: boolean; email?: string } } & { [K in Table]: Rows[K][] };

async function all<T>(table: string, family: string, order: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(`homeseed_${table}`).select("*")
      .eq("family_id", family).order(order).order("id").range(from, from + 999);
    if (error) throw error;
    out.push(...(data as T[]));
    if (data.length < 1000) return out;
  }
}

export async function loadFamily() {
  const { data, error } = await supabase.from("homeseed_families").select("*").is("merged_into", null).maybeSingle();
  if (error) throw error;
  return data as Family | null;
}

/** Guarda un plan completo: crea las materias que falten, el plan y sus lecciones. */
export async function createPlan(
  family: Family, subjects: Subject[], childIds: string[], input: PlanInput,
  onProgress: (d: number, t: number) => void,
) {
  const { lessons, picks, failed, weeks } = await writePlan(input, onProgress);
  const count = await savePlan(family, subjects, childIds, {
    title: picks.map((p) => p.topic || p.subject).join(", "), kind: input.kind, start: input.start, source: failed === weeks ? "template" : "ai",
  }, lessons);
  return { count, failed, weeks };
}

type NewLesson = { date: string; subject: string; title: string; description: string; materials: string; minutes: number };
async function savePlan(
  family: Family, subjects: Subject[], childIds: string[],
  info: { title: string; kind: Plan["kind"]; start: string; source: Plan["source"] }, lessons: NewLesson[],
) {
  const known = [...subjects];
  for (const name of [...new Set(lessons.map((l) => l.subject))]) {
    if (known.some((s) => s.name.toLowerCase() === name.toLowerCase())) continue;
    const { data, error } = await supabase.from("homeseed_subjects")
      .insert({ family_id: family.id, name, color: nextColor(known.map((s) => s.color)) }).select().single();
    if (error) throw error;
    known.push(data as Subject);
  }
  const { data: plan, error } = await supabase.from("homeseed_plans").insert({
    family_id: family.id, title: info.title.slice(0, 160), kind: info.kind,
    start_date: info.start, end_date: lessons[lessons.length - 1].date, source: info.source,
  }).select().single();
  if (error) throw error;
  const rows = lessons.map((l, i) => ({
    family_id: family.id, plan_id: plan.id, child_ids: childIds, date: l.date, position: i, minutes: l.minutes,
    subject_id: known.find((s) => s.name.toLowerCase() === l.subject.toLowerCase())!.id,
    title: l.title.slice(0, 200), description: l.description, materials: l.materials,
  }));
  const ins = await supabase.from("homeseed_lessons").insert(rows);
  if (ins.error) { await supabase.from("homeseed_plans").delete().eq("id", plan.id); throw ins.error; }
  return rows.length;
}

/** Copia un plan compartido en los días de escuela de quien lo recibe. Devuelve el primer día. */
export async function copyPlan(shared: SharedPlan, start: string, age: number) {
  let family = await loadFamily();
  if (!family) {
    const r = await supabase.from("homeseed_families").insert({}).select().single();
    if (r.error) throw r.error;
    family = r.data as Family;
  }
  const [kids, subjects] = await Promise.all([
    supabase.from("homeseed_children").select("id").eq("family_id", family.id),
    supabase.from("homeseed_subjects").select("*").eq("family_id", family.id),
  ]);
  if (kids.error || subjects.error) throw kids.error ?? subjects.error;
  let ids = kids.data.map((c) => c.id as string);
  if (!ids.length) {
    const c = await supabase.from("homeseed_children").insert({ family_id: family.id, name: "Mi peque", age }).select("id").single();
    if (c.error) throw c.error;
    ids = [c.data.id];
  }
  const dates = new Map<number, string>();
  let at = "";
  for (const day of daysOf(shared)) { at = nextSchoolDay(at || start, family.school_days, !at); dates.set(day, at); }
  const lessons = shared.lessons.map((l) => ({ ...l, date: dates.get(l.day)! }));
  await savePlan(family, subjects.data as Subject[], ids,
    { title: subjectsOf(shared).join(", "), kind: dates.size > 7 ? "month" : "week", start: lessons[0].date, source: "template" }, lessons);
  return lessons[0].date;
}

function useStoreValue(initial: Data, reload: () => Promise<void>): Data & Actions {
  const [data, setData] = useState(initial);
  const ref = useRef(data);
  useEffect(() => { ref.current = data; }, [data]);
  useEffect(() => setData(initial), [initial]);

  const oops = useCallback(() => { toast.error("No se guardó. Revisa tu conexión e inténtalo otra vez."); void reload(); }, [reload]);

  const actions = useMemo<Actions>(() => {
    const patchLocal = <K extends Table>(t: K, f: (rows: Rows[K][]) => Rows[K][]) =>
      setData((d) => ({ ...d, [t]: f(d[t] as Rows[K][]) }));

    const add = async <K extends Table>(t: K, row: Partial<Rows[K]>) => {
      const full = { id: crypto.randomUUID(), family_id: ref.current.family.id, ...row };
      const { data: saved, error } = await supabase.from(`homeseed_${t}`).insert(full).select().single();
      if (error) { oops(); return null; }
      patchLocal(t, (rows) => [...rows, saved as Rows[K]]);
      return saved as Rows[K];
    };
    const update = async <K extends Table>(t: K, id: string, patch: Partial<Rows[K]>) => {
      patchLocal(t, (rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
      const { error } = await supabase.from(`homeseed_${t}`).update(patch as Record<string, unknown>).eq("id", id);
      if (error) oops();
      return !error;
    };
    const remove = async <K extends Table>(t: K, id: string) => {
      const row = (ref.current[t] as Rows[K][]).find((r) => r.id === id);
      patchLocal(t, (rows) => rows.filter((r) => r.id !== id));
      const { error } = await supabase.from(`homeseed_${t}`).delete().eq("id", id);
      if (error) { oops(); return; }
      return row;
    };
    const updateFamily = async (patch: Partial<Family>) => {
      setData((d) => ({ ...d, family: { ...d.family, ...patch } }));
      const { error } = await supabase.from("homeseed_families").update(patch).eq("id", ref.current.family.id);
      if (error) oops();
    };

    /** Cambia fechas en bloque, con deshacer. */
    const moveMany = async (moves: Map<string, string>, message: string) => {
      const before = ref.current.lessons.filter((l) => moves.has(l.id));
      if (!before.length) return;
      const save = async (rows: Lesson[]) => {
        const map = new Map(rows.map((r) => [r.id, r.date]));
        patchLocal("lessons", (ls) => ls.map((l) => (map.has(l.id) ? { ...l, date: map.get(l.id)! } : l)));
        const byDate = Map.groupBy(rows, (r) => r.date);
        const res = await Promise.all([...byDate].map(([date, rs]) =>
          supabase.from("homeseed_lessons").update({ date }).in("id", rs.map((r) => r.id))));
        if (res.some((r) => r.error)) { oops(); return false; }
        return true;
      };
      if (await save(before.map((l) => ({ ...l, date: moves.get(l.id)! }))))
        toast.success(message, { action: { label: "Deshacer", onClick: () => void save(before) } });
    };

    return {
      add, update, remove, updateFamily, moveMany, reload,
      /** Recorre todo lo pendiente un día escolar. */
      shiftFrom: (from: string) => {
        const { lessons, family } = ref.current;
        const moves = new Map(lessons.filter((l) => !l.done && l.date >= from).map((l) => [l.id, nextSchoolDay(l.date, family.school_days)]));
        return moveMany(moves, "Listo, todo se recorrió un día");
      },
      /** Reparte pendientes en los próximos días con menos carga. */
      spread: (ids: string[], after: string) => {
        const { lessons, family } = ref.current;
        const days: string[] = [];
        for (let d = after; days.length < 5; ) { d = nextSchoolDay(d, family.school_days); days.push(d); }
        const load = new Map(days.map((d) => [d, lessons.filter((l) => l.date === d && !ids.includes(l.id)).reduce((a, l) => a + l.minutes, 0)]));
        const moves = new Map<string, string>();
        for (const l of lessons.filter((x) => ids.includes(x.id))) {
          const day = days.reduce((a, b) => (load.get(b)! < load.get(a)! ? b : a));
          load.set(day, load.get(day)! + l.minutes);
          moves.set(l.id, day);
        }
        return moveMany(moves, "Repartido en tus próximos días");
      },
    };
  }, [oops, reload]);
  return { ...data, ...actions };
}

type Actions = {
  add: <K extends Table>(t: K, row: Partial<Rows[K]>) => Promise<Rows[K] | null>;
  update: <K extends Table>(t: K, id: string, patch: Partial<Rows[K]>) => Promise<boolean>;
  remove: <K extends Table>(t: K, id: string) => Promise<Rows[K] | undefined>;
  updateFamily: (p: Partial<Family>) => Promise<void>;
  moveMany: (m: Map<string, string>, message: string) => Promise<void>;
  shiftFrom: (from: string) => Promise<void>;
  spread: (ids: string[], after: string) => Promise<void>;
  reload: () => Promise<void>;
};

const Ctx = createContext<(Data & Actions) | null>(null);
export const useStore = () => useContext(Ctx)!;

function Ready({ data, reload, children }: { data: Data; reload: () => Promise<void>; children: React.ReactNode }) {
  const value = useStoreValue(data, reload);
  useEffect(() => { document.documentElement.dataset.theme = value.family.theme; }, [value.family.theme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const router = useRouter();
  const reload = useCallback(async () => {
    try {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return router.replace("/");
      const family = await loadFamily();
      if (!family) return router.replace("/empezar");
      const [kids, subjects, plans, lessons, journal] = await Promise.all([
        all<Child>("children", family.id, "created_at"), all<Subject>("subjects", family.id, "created_at"),
        all<Plan>("plans", family.id, "start_date"), all<Lesson>("lessons", family.id, "position"),
        all<Entry>("journal", family.id, "date"),
      ]);
      setError(false);
      setData({
        family: { ...family, hours_per_day: Number(family.hours_per_day) }, children: kids, subjects, plans, lessons, journal,
        user: { anonymous: !!s.session.user.is_anonymous, email: s.session.user.email },
      });
    } catch { setError(true); }
  }, [router]);
  useEffect(() => { void reload(); }, [reload]);

  if (error && !data) return (
    <div className="center"><p>No pudimos cargar tu plan.</p><button className="btn" onClick={() => void reload()}>Reintentar</button></div>
  );
  if (!data) return <div className="center" aria-busy="true"><div className="seedling" aria-label="Cargando" /></div>;
  return <Ready data={data} reload={reload}>{children}</Ready>;
}
