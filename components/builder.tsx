"use client";
import { useState } from "react";
import { Check, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PRESETS, localTopic, suggestTopics, type Pick } from "@/lib/plan";

/** Materias como chips; cada una puede llevar uno o varios temas. */
export function SubjectPicker({ picks, onChange, ages, extra = [], beforeSuggest }: {
  picks: Pick[]; onChange: (p: Pick[]) => void; ages: number[]; extra?: string[]; beforeSuggest: () => Promise<unknown>;
}) {
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const names = [...new Set([...extra, ...PRESETS.map((p) => p.name), ...picks.map((p) => p.subject)])];
  const has = (n: string) => picks.some((p) => p.subject === n);
  const toggle = (n: string) => onChange(has(n) ? picks.filter((p) => p.subject !== n) : [...picks, { subject: n, topic: "" }]);
  const addCustom = () => { const n = custom.trim().slice(0, 60); if (n && !has(n)) onChange([...picks, { subject: n, topic: "" }]); setCustom(""); };

  const suggest = async () => {
    const blank = picks.map((p, i) => ({ ...p, i })).filter((p) => !p.topic.trim());
    const target = blank.length ? blank : picks.map((p, i) => ({ ...p, i }));
    setBusy(true);
    let topics: string[] = [];
    try { await beforeSuggest(); topics = await suggestTopics(target.map((p) => p.subject), ages); }
    catch { toast("La IA no está disponible ahora. Te dejamos ideas de nuestra lista."); }
    onChange(picks.map((p, i) => { const k = target.findIndex((t) => t.i === i); return k < 0 ? p : { ...p, topic: topics[k] || localTopic(p.subject) || p.topic }; }));
    setBusy(false);
  };

  return (
    <div className="stack">
      <div className="chips">
        {names.map((n) => (
          <button type="button" key={n} className="chip" aria-pressed={has(n)} onClick={() => toggle(n)}>{has(n) && <Check size={15} strokeWidth={3} />}{n}</button>
        ))}
        <form className="chip-input" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
          <input value={custom} onChange={(e) => setCustom(e.target.value)} onBlur={addCustom} placeholder="Otra materia" aria-label="Otra materia" maxLength={60} />
        </form>
      </div>
      {picks.length > 0 && (
        <div className="stack-s">
          <div className="between">
            <p className="label">Temas <span className="muted">(opcional)</span></p>
            <button type="button" className="btn-text" disabled={busy} onClick={() => void suggest()}><Sparkles size={16} />{busy ? "Pensando…" : "Sugerir temas"}</button>
          </div>
          {picks.map((p, i) => (
            <div key={i} className="topic">
              <span>{p.subject}</span>
              <input value={p.topic} maxLength={120} placeholder="Lo elegimos por ti" aria-label={`Tema de ${p.subject}`}
                onChange={(e) => onChange(picks.map((x, j) => (j === i ? { ...x, topic: e.target.value } : x)))} />
              <button type="button" className="icon-btn" aria-label={`Agregar otro tema de ${p.subject}`} title="Otro tema"
                onClick={() => onChange([...picks.slice(0, i + 1), { subject: p.subject, topic: "" }, ...picks.slice(i + 1)])}><Plus size={18} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Growing({ done, total }: { done: number; total: number }) {
  return (
    <div className="growing" role="status">
      <div className="seedling" />
      <p className="h2">Sembrando tu plan</p>
      <p className="muted">{total > 1 ? `Semana ${Math.min(done + 1, total)} de ${total}` : "Escribiendo cada lección para sus edades"}</p>
    </div>
  );
}
