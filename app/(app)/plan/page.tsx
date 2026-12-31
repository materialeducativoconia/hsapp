"use client";
import { ChevronLeft, ChevronRight, Plus, Printer, Share2, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LessonSheet } from "@/components/lesson-sheet";
import { NewPlan } from "@/components/new-plan";
import { ShareSheet } from "@/components/share-sheet";
import { LessonRow, Seg, Sheet } from "@/components/ui";
import { addDays, addMonths, cap, fmt, hrs, longDay, monthEnd, monthStart, today, weekOf, weekStart } from "@/lib/dates";
import { planCard } from "@/lib/card";
import { colorOf } from "@/lib/plan";
import { toShared } from "@/lib/share";
import { useStore } from "@/lib/store";
import type { Lesson } from "@/lib/types";

export default function PlanPage() {
  const s = useStore();
  const [view, setView] = useState<"week" | "month">("week");
  const [at, setAt] = useState(today());
  const [open, setOpen] = useState<Lesson | { date: string } | null>(null);
  const [create, setCreate] = useState(false);
  const [manage, setManage] = useState(false);
  const [share, setShare] = useState(false);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  useEffect(() => { const d = new URLSearchParams(location.search).get("dia"); if (d && /^\d{4}-\d\d-\d\d$/.test(d)) setAt(d); }, []);

  const days = view === "week" ? weekOf(at) : (() => { const out: string[] = []; for (let d = weekStart(monthStart(at)); d <= monthEnd(at) || out.length % 7; d = addDays(d, 1)) out.push(d); return out; })();
  const of = (d: string) => s.lessons.filter((l) => l.date === d).sort((a, b) => a.position - b.position);
  const move = (n: number) => setAt(view === "week" ? addDays(at, 7 * n) : addMonths(at, n));
  const drop = (d: string) => { const l = s.lessons.find((x) => x.id === drag); if (l && l.date !== d) void s.moveMany(new Map([[l.id, d]]), `Movida a ${longDay(d).toLowerCase()}`); setDrag(null); setOver(null); };
  const title = view === "week" ? `${fmt(days[0], { day: "numeric", month: "short" })} al ${fmt(days[6], { day: "numeric", month: "short" })}` : cap(fmt(at, { month: "long", year: "numeric" }));
  const shown = view === "week" ? days : days.filter((d) => d.slice(0, 7) === at.slice(0, 7));
  const visible = s.lessons.filter((l) => shown.includes(l.date));
  const total = visible.reduce((a, l) => a + l.minutes, 0);
  const draw = () => {
    const line = (l: Lesson) => ({ text: l.title, color: colorOf(s.subjects.find((x) => x.id === l.subject_id)?.color) });
    const groups = view === "week" ? shown.map((d) => ({ label: cap(fmt(d, { weekday: "long" })), lines: of(d).map(line) }))
      : [...new Set(shown.map(weekStart))].map((w, i) => ({ label: `Semana ${i + 1}`, lines: shown.filter((d) => weekStart(d) === w).flatMap(of).map(line) }));
    return planCard(view === "week" ? "Nuestra semana en casa" : "Nuestro mes en casa", `${title}, ${hrs(total)} de aprendizaje`, groups.filter((g) => g.lines.length));
  };

  return (
    <>
      <header className="page-head">
        <div><h1 className="h1">{title}</h1><p className="muted">{total ? `${hrs(total)} planeadas` : "Nada planeado todavía"}</p></div>
        <button className="btn" onClick={() => setCreate(true)}><Sparkles size={17} />Nuevo plan</button>
      </header>
      <div className="bar no-print">
        <Seg label="Vista" value={view} onChange={setView} options={[["week", "Semana"], ["month", "Mes"]]} />
        <div className="bar-nav"><button className="icon-btn" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft size={20} /></button><button className="btn-text" onClick={() => setAt(today())}>Hoy</button><button className="icon-btn" aria-label="Siguiente" onClick={() => move(1)}><ChevronRight size={20} /></button></div>
        <span className="grow" />
        {s.plans.length > 0 && <button className="btn-text" onClick={() => setManage(true)}>Mis planes</button>}
        {visible.length > 0 && <button className="btn-text" onClick={() => setShare(true)}><Share2 size={17} />Compartir</button>}
        <button className="icon-btn" aria-label="Imprimir" title="Imprimir" onClick={() => print()}><Printer size={19} /></button>
      </div>
      {view === "week" ? (
        <div className="week">{days.map((d) => (
          <section key={d} className={`day ${d === today() ? "is-today" : ""} ${over === d ? "is-over" : ""}`} onDragOver={(e) => { if (drag) { e.preventDefault(); if (over !== d) setOver(d); } }} onDrop={() => drop(d)}>
            <h2><span>{cap(fmt(d, { weekday: "short" }))}</span> {Number(d.slice(8))}<button className="icon-btn no-print" aria-label={`Agregar lección el ${longDay(d)}`} onClick={() => setOpen({ date: d })}><Plus size={16} /></button></h2>
            <ul className="rows">{of(d).map((l) => (
              <div key={l.id} draggable onDragStart={() => setDrag(l.id)} onDragEnd={() => { setDrag(null); setOver(null); }} className={drag === l.id ? "dragging" : ""}>
                <LessonRow lesson={l} subject={s.subjects.find((x) => x.id === l.subject_id)} onToggle={() => void s.update("lessons", l.id, { done: !l.done })} onOpen={() => setOpen(l)} />
              </div>
            ))}</ul>
          </section>
        ))}</div>
      ) : (
        <div className="month card">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((x) => <b key={x}>{x}</b>)}
          {days.map((d) => { const ls = of(d); return (
            <button key={d} className={`${d.slice(0, 7) !== at.slice(0, 7) ? "out" : ""} ${d === today() ? "is-today" : ""}`} onClick={() => { setAt(d); setView("week"); }} aria-label={`${longDay(d)}, ${ls.length} lecciones`}>
              <span>{Number(d.slice(8))}</span>
              <ul>{ls.slice(0, 3).map((l) => { const x = s.subjects.find((y) => y.id === l.subject_id); return <li key={l.id} className={l.done ? "is-done" : ""}><i style={{ background: colorOf(x?.color) }} /><em>{x?.name ?? l.title}</em></li>; })}{ls.length > 3 && <li><em>y {ls.length - 3} más</em></li>}</ul>
            </button>); })}
        </div>
      )}
      <LessonSheet target={open} onClose={() => setOpen(null)} />
      <NewPlan key={create ? "o" : "c"} open={create} onClose={() => setCreate(false)} onDone={(d) => { setAt(d); }} />
      <ShareSheet open={share} onClose={() => setShare(false)} title={view === "week" ? "Compartir esta semana" : "Compartir este mes"} fileName={`homeseed-plan-${shown[0]}`} draw={draw}
        link={{ from: shown[0], to: shown[shown.length - 1], build: (ages) => toShared(visible, s.subjects, ages) }} />
      <Sheet open={manage} onClose={() => setManage(false)} title="Mis planes">
        <ul className="plans">{[...s.plans].reverse().map((p) => { const ls = s.lessons.filter((l) => l.plan_id === p.id); return (
          <li key={p.id}><button className="row-text" onClick={() => { setAt(p.start_date); setManage(false); }}><span className="row-title">{p.title}</span><span className="row-meta">{fmt(p.start_date, { day: "numeric", month: "short" })} al {fmt(p.end_date, { day: "numeric", month: "short" })}, {ls.filter((l) => l.done).length} de {ls.length} lecciones</span></button>
            <button className="icon-btn danger" aria-label={`Eliminar plan ${p.title}`} onClick={() => { if (confirm(`¿Eliminar este plan y sus ${ls.length} lecciones? No se puede deshacer.`)) void s.remove("plans", p.id).then(() => s.reload()).then(() => toast("Plan eliminado")); }}><Trash2 size={18} /></button></li>); })}</ul>
      </Sheet>
    </>
  );
}
