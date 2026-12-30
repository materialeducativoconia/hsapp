"use client";
import { ArrowLeft, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Growing, SubjectPicker } from "@/components/builder";
import { DayPicker, Seg, Stepper } from "@/components/ui";
import { hrs, today } from "@/lib/dates";
import { createPlan, loadFamily } from "@/lib/store";
import { ensureSession, supabase } from "@/lib/supabase";
import type { Pick } from "@/lib/plan";

const DRAFT = "homeseed-draft";
type Draft = { step: number; kids: { name: string; age: number }[]; picks: Pick[]; hours: number; days: number[]; kind: "week" | "month"; notes: string };
const EMPTY: Draft = { step: 0, kids: [{ name: "", age: 7 }], picks: [], hours: 3, days: [1, 2, 3, 4, 5], kind: "week", notes: "" };

export default function Start() {
  const router = useRouter();
  const [d, setD] = useState<Draft>(EMPTY);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  useEffect(() => {
    void (async () => {
      try { const saved = localStorage.getItem(DRAFT); if (saved) setD({ ...EMPTY, ...JSON.parse(saved) }); } catch { /* borrador ilegible */ }
      const { data } = await supabase.auth.getSession();
      if (data.session && (await loadFamily().catch(() => null))) return router.replace("/hoy");
      setReady(true);
    })();
  }, [router]);
  useEffect(() => { if (ready) localStorage.setItem(DRAFT, JSON.stringify(d)); }, [d, ready]);

  const kids = d.kids.map((k, i) => ({ age: k.age, name: k.name.trim() || (d.kids.length > 1 ? `Peque ${i + 1}` : "Mi peque") }));
  const can = d.step !== 1 || d.picks.length > 0;

  const create = async () => {
    setProgress([0, 1]);
    try {
      await ensureSession();
      // si un intento anterior falló a medias, se retoma la misma familia
      let family = await loadFamily();
      if (!family) {
        const r = await supabase.from("homeseed_families").insert({ hours_per_day: d.hours, school_days: d.days }).select().single();
        if (r.error) throw r.error;
        family = r.data;
      }
      await supabase.from("homeseed_children").delete().eq("family_id", family!.id);
      const c = await supabase.from("homeseed_children").insert(kids.map((k) => ({ ...k, family_id: family!.id }))).select("id");
      if (c.error) throw c.error;
      const known = await supabase.from("homeseed_subjects").select("*").eq("family_id", family!.id);
      const r = await createPlan(family!, known.data ?? [], c.data.map((x) => x.id),
        { picks: d.picks, ages: kids.map((k) => k.age), hours: d.hours, days: d.days, start: today(), kind: d.kind, notes: d.notes },
        (a, b) => setProgress([a, b]));
      localStorage.removeItem(DRAFT);
      if (r.failed) toast("La IA no respondió en parte del plan. Usamos una guía base que puedes editar.", { duration: 8000 });
      router.replace("/hoy?bienvenida=1");
    } catch {
      setProgress(null);
      toast.error("No se pudo crear el plan. Tus respuestas siguen aquí, inténtalo otra vez.");
    }
  };
  const next = (e: React.FormEvent) => { e.preventDefault(); if (!can) return; if (d.step < 2) { set({ step: d.step + 1 }); scrollTo(0, 0); } else void create(); };

  if (progress) return <div className="center"><Growing done={progress[0]} total={progress[1]} /></div>;
  return (
    <form className="wizard" onSubmit={next}>
      <header>
        {d.step ? <button type="button" className="icon-btn" aria-label="Atrás" onClick={() => set({ step: d.step - 1 })}><ArrowLeft size={20} /></button>
          : <Link className="icon-btn" href="/" aria-label="Volver al inicio"><ArrowLeft size={20} /></Link>}
        <div className="track" role="progressbar" aria-label="Avance" aria-valuemin={1} aria-valuemax={3} aria-valuenow={d.step + 1}><i style={{ transform: `scaleX(${(d.step + 1) / 3})` }} /></div>
      </header>
      <main key={d.step} className="step">
        {d.step === 0 && <>
          <h1 className="h1">¿Con quién aprendes en casa?</h1>
          <p className="lead">La edad nos ayuda a escribir lecciones a su medida.</p>
          <div className="stack-s">
            {d.kids.map((k, i) => {
              const edit = (p: Partial<typeof k>) => set({ kids: d.kids.map((x, j) => (j === i ? { ...x, ...p } : x)) });
              return (
                <div className="kid" key={i}>
                  <input className="input" autoComplete="off" maxLength={40} value={k.name} onChange={(e) => edit({ name: e.target.value })} placeholder="Nombre o apodo" aria-label={`Nombre ${i + 1}`} />
                  <Stepper label="Edad" value={k.age} onChange={(age) => edit({ age })} min={2} max={18} step={1} format={(n) => `${n} años`} />
                  {d.kids.length > 1 && <button type="button" className="icon-btn" aria-label={`Quitar ${k.name || "peque"}`} onClick={() => set({ kids: d.kids.filter((_, j) => j !== i) })}><X size={18} /></button>}
                </div>
              );
            })}
            {d.kids.length < 12 && <button type="button" className="btn-text" onClick={() => set({ kids: [...d.kids, { name: "", age: 7 }] })}><Plus size={17} />Agregar otro</button>}
          </div>
        </>}
        {d.step === 1 && <>
          <h1 className="h1">¿Qué quieren aprender?</h1>
          <p className="lead">Toca las materias. Si no tienes un tema en mente, lo elegimos por ti.</p>
          <SubjectPicker picks={d.picks} onChange={(picks) => set({ picks })} ages={kids.map((k) => k.age)} beforeSuggest={ensureSession} />
        </>}
        {d.step === 2 && <>
          <h1 className="h1">¿Cuánto tiempo tienen?</h1>
          <p className="lead">Lo que sea realista. Puedes cambiarlo cuando quieras.</p>
          <div className="stack">
            <div className="stack-s"><p className="label">Horas al día</p><Stepper label="Horas al día" value={d.hours} onChange={(hours) => set({ hours })} min={0.5} max={8} step={0.5} format={(h) => hrs(h * 60)} /></div>
            <div className="stack-s"><p className="label">Días de escuela</p><DayPicker value={d.days} onChange={(days) => set({ days })} /></div>
            <div className="stack-s"><p className="label">Planear</p><Seg label="Planear" value={d.kind} onChange={(kind) => set({ kind })} options={[["week", "Una semana"], ["month", "Un mes"]]} /></div>
            <label className="stack-s"><span className="label">Algo que debamos saber <span className="muted">(opcional)</span></span>
              <textarea className="input" rows={2} maxLength={500} value={d.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Aprende mejor en movimiento, usamos Charlotte Mason…" /></label>
          </div>
        </>}
      </main>
      <footer><button className="btn btn-lg" disabled={!can}>{d.step < 2 ? (can ? "Continuar" : "Elige al menos una materia") : "Crear mi plan"}</button></footer>
    </form>
  );
}
