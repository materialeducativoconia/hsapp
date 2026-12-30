"use client";
import { useState } from "react";
import { toast } from "sonner";
import { DayPicker, Seg, Sheet, Stepper } from "./ui";
import { Growing, SubjectPicker } from "./builder";
import { createPlan, useStore } from "@/lib/store";
import { addDays, hrs, today } from "@/lib/dates";
import type { Pick } from "@/lib/plan";

export function NewPlan({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (start: string) => void }) {
  const s = useStore();
  const last = s.lessons.reduce((a, l) => (l.date > a ? l.date : a), "");
  const [picks, setPicks] = useState<Pick[]>([]);
  const [kind, setKind] = useState<"week" | "month">("week");
  const [hours, setHours] = useState(s.family.hours_per_day);
  const [days, setDays] = useState(s.family.school_days);
  const [start, setStart] = useState(last >= today() ? addDays(last, 1) : today());
  const [kids, setKids] = useState(s.children.map((c) => c.id));
  const [notes, setNotes] = useState("");
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const chosen = s.children.filter((c) => kids.includes(c.id));

  const go = async () => {
    setProgress([0, 1]);
    try {
      const r = await createPlan(s.family, s.subjects, kids, { picks, ages: chosen.map((c) => c.age), hours, days, start, kind, notes }, (d, t) => setProgress([d, t]));
      await s.reload();
      if (r.failed) toast("La IA no respondió en parte del plan. Usamos una guía base que puedes editar.", { duration: 8000 });
      else toast.success(`${r.count} lecciones listas`);
      setPicks([]); setNotes("");
      onDone(start); onClose();
    } catch { toast.error("No se pudo guardar el plan. Inténtalo otra vez."); }
    setProgress(null);
  };

  return (
    <Sheet open={open} onClose={onClose} title={progress ? "" : "Nuevo plan"} dismissible={!progress}>
      {progress ? <Growing done={progress[0]} total={progress[1]} /> : (
        <div className="stack">
          <Seg label="Duración" value={kind} onChange={setKind} options={[["week", "Una semana"], ["month", "Un mes"]]} />
          {s.children.length > 1 && (
            <div className="stack-s"><p className="label">Para quién</p>
              <div className="chips">{s.children.map((c) => (
                <button type="button" key={c.id} className="chip" aria-pressed={kids.includes(c.id)}
                  onClick={() => setKids((k) => (k.includes(c.id) ? (k.length > 1 ? k.filter((x) => x !== c.id) : k) : [...k, c.id]))}>{c.name}</button>
              ))}</div>
            </div>
          )}
          <SubjectPicker picks={picks} onChange={setPicks} ages={chosen.map((c) => c.age)} extra={s.subjects.map((x) => x.name)} beforeSuggest={async () => {}} />
          <div className="two">
            <div className="stack-s"><p className="label">Horas al día</p><Stepper label="Horas al día" value={hours} onChange={setHours} min={0.5} max={8} step={0.5} format={(h) => hrs(h * 60)} /></div>
            <label className="stack-s"><span className="label">Empieza</span><input className="input" type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} /></label>
          </div>
          <div className="stack-s"><p className="label">Días</p><DayPicker value={days} onChange={setDays} /></div>
          <label className="stack-s"><span className="label">Algo que debamos saber <span className="muted">(opcional)</span></span>
            <textarea className="input" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Aprende mejor en movimiento, usamos Charlotte Mason…" />
          </label>
          <button className="btn btn-lg" disabled={!picks.length} onClick={() => void go()}>{picks.length ? "Crear plan" : "Elige al menos una materia"}</button>
        </div>
      )}
    </Sheet>
  );
}
