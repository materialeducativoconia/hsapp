"use client";
import { CloudRain, Plus, Tablet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { JournalForm } from "@/components/journal";
import { LessonSheet } from "@/components/lesson-sheet";
import { Plant } from "@/components/plant";
import { NewPlan } from "@/components/new-plan";
import { LessonRow, Sheet } from "@/components/ui";
import { DAY_LETTERS, addDays, cap, fmt, hrs, longDay, today, weekOf, weekday } from "@/lib/dates";
import { colorOf } from "@/lib/plan";
import { useStore } from "@/lib/store";
import { signInWithGoogle } from "@/lib/supabase";
import type { Lesson } from "@/lib/types";

export default function Today() {
  const s = useStore();
  const t = today();
  const [day, setDay] = useState(t);
  const [kid, setKid] = useState<string | null>(null);
  const [open, setOpen] = useState<Lesson | { date: string } | null>(null);
  const [rain, setRain] = useState(false);
  const [plan, setPlan] = useState(false);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (!new URLSearchParams(location.search).has("bienvenida")) return;
    history.replaceState(null, "", "/hoy");
    setWelcome(true);
    // si hoy no es día de escuela, abre en el primer día con lecciones
    const first = s.lessons.map((l) => l.date).sort()[0];
    if (first) setDay(first);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const week = weekOf(day);
  const mine = (l: Lesson) => !kid || !l.child_ids.length || l.child_ids.includes(kid);
  const list = s.lessons.filter((l) => l.date === day && mine(l)).sort((a, b) => a.position - b.position);
  const pending = list.filter((l) => !l.done);
  const late = s.lessons.filter((l) => !l.done && l.date < t);
  const inWeek = s.lessons.filter((l) => l.date >= week[0] && l.date <= week[6] && mine(l));
  const subs = s.subjects.map((x) => { const ls = inWeek.filter((l) => l.subject_id === x.id); return { ...x, n: ls.length, p: ls.length ? ls.filter((l) => l.done).length / ls.length : 0 }; }).filter((x) => x.n);

  const toggle = (l: Lesson) => {
    const last = !l.done && pending.length === 1 && day === t;
    void s.update("lessons", l.id, { done: !l.done });
    if (last) toast.success("Día completo. Buen trabajo, equipo.");
  };

  return (
    <>
      <header className="page-head">
        <div><h1 className="h1">{longDay(day)}</h1><p className="muted">{cap(fmt(day, { weekday: "long", day: "numeric", month: "long" }))}{list.length > 0 && `, ${hrs(list.reduce((a, l) => a + l.minutes, 0))}`}</p></div>
        <Link href="/peque" className="btn btn-soft"><Tablet size={17} />Modo peques</Link>
      </header>

      <div className="strip" role="group" aria-label="Días de la semana">
        {week.map((d) => {
          const ls = s.lessons.filter((l) => l.date === d && mine(l)); const p = ls.length ? ls.filter((l) => l.done).length / ls.length : 0;
          return <button key={d} aria-pressed={d === day} aria-label={`${longDay(d)}, ${ls.filter((l) => l.done).length} de ${ls.length}`} className={d === t ? "is-today" : ""} onClick={() => setDay(d)}>
            <span>{DAY_LETTERS[weekday(d)]}</span><b>{Number(d.slice(8))}</b><i><em style={{ transform: `scaleX(${p})` }} /></i></button>;
        })}
      </div>

      {welcome && (
        <div className="note"><div><b>Tu plan está listo.</b><p>Toca una lección para ver qué hacer. Márcala al terminar y mira crecer su planta.</p></div>
          <button className="btn-text" onClick={() => setWelcome(false)}>Entendido</button></div>
      )}
      {!welcome && late.length > 0 && (
        <div className="note"><div><b>{late.length === 1 ? "Quedó 1 lección pendiente" : `Quedaron ${late.length} lecciones pendientes`}</b><p>Podemos acomodarlas en tus próximos días.</p></div>
          <button className="btn btn-soft" onClick={() => void s.spread(late.map((l) => l.id), addDays(t, -1))}>Repartir</button></div>
      )}

      <div className="cols">
        <section>
          {s.children.length > 1 && (
            <div className="chips filter"><button className="chip" aria-pressed={!kid} onClick={() => setKid(null)}>Todos</button>
              {s.children.map((c) => <button key={c.id} className="chip" aria-pressed={kid === c.id} onClick={() => setKid(c.id)}>{c.name}</button>)}</div>
          )}
          {list.length ? (
            <ul className="rows card">{list.map((l) => (
              <LessonRow key={l.id} lesson={l} subject={s.subjects.find((x) => x.id === l.subject_id)} onToggle={() => toggle(l)} onOpen={() => setOpen(l)}
                who={s.children.length > 1 && l.child_ids.length < s.children.length ? s.children.filter((c) => l.child_ids.includes(c.id)).map((c) => c.name).join(" y ") : undefined} />
            ))}</ul>
          ) : (
            <div className="empty card"><p><b>Día libre.</b> Descansen, o siembren algo nuevo.</p><button className="btn" onClick={() => setPlan(true)}>Crear un plan</button></div>
          )}
          <div className="under">
            <button className="btn-text" onClick={() => setOpen({ date: day })}><Plus size={17} />Agregar lección</button>
            {pending.length > 0 && day >= t && <button className="btn-text" onClick={() => setRain(true)}><CloudRain size={17} />{day === t ? "Hoy no se pudo" : "Ese día no podremos"}</button>}
          </div>
        </section>
        <aside>
          {subs.length > 0 && (
            <Link href="/progreso" className="garden card" aria-label="Ver progreso">
              <p className="label">Tu jardín esta semana</p>
              <div className="garden-row">{subs.map((x, i) => <div key={x.id}><Plant size={64} color={colorOf(x.color)} variant={i} progress={x.p} /><span>{x.name}</span></div>)}</div>
            </Link>
          )}
          {day <= t && <div className="card pad stack-s"><p className="label">¿Cómo estuvo {day === t ? "hoy" : "ese día"}?</p><JournalForm key={day} date={day} compact /></div>}
          {s.user.anonymous && s.lessons.some((l) => l.done) && (
            <div className="card pad stack-s"><b>Guarda tu plan</b><p className="muted">Por ahora solo vive en este dispositivo. Con Google lo abres en cualquiera.</p>
              <button className="btn btn-soft" onClick={() => signInWithGoogle().catch(() => toast.error("No se pudo abrir Google. Inténtalo otra vez."))}>Guardar con Google</button></div>
          )}
        </aside>
      </div>

      <LessonSheet target={open} onClose={() => setOpen(null)} />
      <NewPlan open={plan} onClose={() => setPlan(false)} onDone={setDay} />
      <Sheet open={rain} onClose={() => setRain(false)} title="Está bien. ¿Qué hacemos con lo pendiente?">
        <div className="stack-s">
          <button className="option" onClick={() => { setRain(false); void s.shiftFrom(day); }}><b>Recorrer todo un día</b><span>El plan completo se mueve al siguiente día de escuela.</span></button>
          <button className="option" onClick={() => { setRain(false); void s.spread(s.lessons.filter((l) => l.date === day && !l.done).map((l) => l.id), day); }}><b>Repartir en los próximos días</b><span>Va a los días con menos carga. El resto no cambia.</span></button>
        </div>
      </Sheet>
    </>
  );
}
