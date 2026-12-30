"use client";
import { useEffect, useState } from "react";
import { Play, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, Stepper } from "./ui";
import { useStore } from "@/lib/store";
import { hrs, today } from "@/lib/dates";
import { colorOf, nextColor } from "@/lib/plan";
import type { Lesson } from "@/lib/types";

const KEY = "homeseed-timer";
type Timer = { id: string; at: number };
const readTimer = (): Timer | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; } };

/** El cronómetro vive en el teléfono: sigue contando aunque se cierre la app. */
export function useTimer() {
  const s = useStore();
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const sync = () => { setTimer(readTimer()); setNow(Date.now()); };
    sync();
    const t = setInterval(sync, 1000);
    return () => clearInterval(t);
  }, []);
  const lesson = timer && s.lessons.find((l) => l.id === timer.id);
  const stop = async () => {
    const t = readTimer(); if (!t) return;
    const l = s.lessons.find((x) => x.id === t.id);
    localStorage.removeItem(KEY); setTimer(null);
    if (!l) return;
    const min = Math.min(1440, (l.actual_minutes ?? 0) + Math.max(1, Math.round((Date.now() - t.at) / 60000)));
    if (await s.update("lessons", l.id, { actual_minutes: min })) toast.success(`Tiempo registrado: ${hrs(min)}`);
  };
  const start = async (id: string) => { await stop(); const t = { id, at: Date.now() }; localStorage.setItem(KEY, JSON.stringify(t)); setTimer(t); setNow(Date.now()); };
  const sec = timer ? Math.max(0, Math.floor((now - timer.at) / 1000)) : 0;
  return { lesson, start, stop, clock: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` };
}

type Props = { target: Lesson | { date: string } | null; onClose: () => void };
export function LessonSheet({ target, onClose }: Props) {
  // conserva el contenido mientras la hoja se cierra
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);
  return (
    <Sheet open={!!target} onClose={onClose} title={shown && "id" in shown ? "Lección" : "Nueva lección"}>
      {shown && <Form key={"id" in shown ? shown.id : "new" + shown.date} target={shown} onClose={onClose} />}
    </Sheet>
  );
}

function Form({ target, onClose }: { target: Lesson | { date: string }; onClose: () => void }) {
  const s = useStore();
  const timer = useTimer();
  const old = "id" in target ? s.lessons.find((l) => l.id === target.id) : undefined;
  const [f, setF] = useState({
    title: old?.title ?? "", description: old?.description ?? "", materials: old?.materials ?? "", notes: old?.notes ?? "",
    minutes: old?.minutes ?? 30, date: old?.date ?? target.date, subject: s.subjects.find((x) => x.id === old?.subject_id)?.name ?? "",
    child_ids: old?.child_ids ?? s.children.map((c) => c.id),
  });
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const running = timer.lesson?.id === old?.id && !!old;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { subject, ...rest } = f;
    const name = subject.trim();
    let sid = s.subjects.find((x) => x.name.toLowerCase() === name.toLowerCase())?.id ?? null;
    if (name && !sid) sid = (await s.add("subjects", { name, color: nextColor(s.subjects.map((x) => x.color)) }))?.id ?? null;
    const row = { ...rest, title: f.title.trim(), subject_id: sid };
    const ok = old ? await s.update("lessons", old.id, row) : await s.add("lessons", { ...row, position: Date.now() % 1e9 });
    if (ok) onClose();
  };
  const del = async () => {
    if (!old) return;
    onClose();
    const row = await s.remove("lessons", old.id);
    if (row) toast("Lección eliminada", { action: { label: "Deshacer", onClick: () => void s.add("lessons", row) } });
  };

  return (
    <form className="stack" onSubmit={(e) => void save(e)}>
      {old && (
        <button type="button" className="btn btn-soft" onClick={() => void (running ? timer.stop() : timer.start(old.id))}>
          {running ? <><Square size={16} fill="currentColor" /> Terminar, {timer.clock}</> : <><Play size={16} fill="currentColor" /> Iniciar cronómetro</>}
        </button>
      )}
      <label className="stack-s"><span className="label">Título</span><input className="input" required maxLength={200} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Contar hojas en el jardín" /></label>
      <label className="stack-s"><span className="label">Qué hacer</span><textarea className="input" rows={old ? 5 : 2} maxLength={4000} value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
      <label className="stack-s"><span className="label">Materiales</span><input className="input" maxLength={1000} value={f.materials} onChange={(e) => set({ materials: e.target.value })} /></label>
      <div className="stack-s"><p className="label">Materia</p>
        <div className="chips">
          {s.subjects.map((x) => <button type="button" key={x.id} className="chip" aria-pressed={f.subject === x.name} onClick={() => set({ subject: x.name })}><i className="dot" style={{ background: colorOf(x.color) }} />{x.name}</button>)}
          <span className="chip-input"><input aria-label="Otra materia" placeholder="Otra materia" maxLength={60} value={s.subjects.some((x) => x.name === f.subject) ? "" : f.subject} onChange={(e) => set({ subject: e.target.value })} /></span>
        </div>
      </div>
      <div className="two">
        <div className="stack-s"><p className="label">Duración</p><Stepper label="Duración" value={f.minutes} onChange={(minutes) => set({ minutes })} min={5} max={300} step={5} format={hrs} /></div>
        <label className="stack-s"><span className="label">Día</span><input className="input" type="date" required value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
      </div>
      {s.children.length > 1 && (
        <div className="stack-s"><p className="label">Para quién</p><div className="chips">{s.children.map((c) => (
          <button type="button" key={c.id} className="chip" aria-pressed={f.child_ids.includes(c.id)}
            onClick={() => set({ child_ids: f.child_ids.includes(c.id) ? f.child_ids.filter((x) => x !== c.id) : [...f.child_ids, c.id] })}>{c.name}</button>
        ))}</div></div>
      )}
      {old && <label className="stack-s"><span className="label">Cómo les fue</span><textarea className="input" rows={2} maxLength={4000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Le costó al principio, luego lo explicó solo" /></label>}
      <div className="actions">
        {old && <button type="button" className="icon-btn danger" aria-label="Eliminar lección" onClick={() => void del()}><Trash2 size={19} /></button>}
        <button className="btn btn-lg">{old ? "Guardar" : f.date === today() ? "Agregar a hoy" : "Agregar"}</button>
      </div>
    </form>
  );
}
