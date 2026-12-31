"use client";
import { CalendarPlus, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DayPicker, Stepper } from "@/components/ui";
import { addDays, fmt, hrs, today } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { signInWithGoogle, supabase } from "@/lib/supabase";

const THEMES = [["bosque", "Bosque", "#1c6b47"], ["lago", "Lago", "#2559a8"], ["ciruela", "Ciruela", "#74408c"], ["barro", "Barro", "#a8482a"], ["tinta", "Tinta", "#1f2623"]];

function save(name: string, type: string, text: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const ics = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// el estándar pide líneas de 75 bytes como máximo
const fold = (l: string) => { const out: string[] = []; let cur = ""; for (const ch of l) { if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = ""; } cur += ch; } return [...out, cur].join("\r\n "); };

export default function Settings() {
  const s = useStore();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState(s.family.year_goal_hours?.toString() ?? "");
  const [busy, setBusy] = useState(false);
  const [shares, setShares] = useState<{ code: string; start_date: string; end_date: string }[]>([]);
  useEffect(() => { void supabase.from("homeseed_shares").select("code,start_date,end_date").order("start_date", { ascending: false }).then(({ data }) => setShares(data ?? [])); }, []);
  const unshare = async (code: string) => {
    if (!confirm("El enlace dejará de funcionar. Las copias que otras familias ya hicieron se conservan. ¿Continuar?")) return;
    const { error } = await supabase.from("homeseed_shares").delete().eq("code", code);
    if (error) return void toast.error("No se pudo desactivar. Inténtalo otra vez.");
    setShares((x) => x.filter((y) => y.code !== code)); toast("Enlace desactivado");
  };

  const calendar = () => {
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const events = s.lessons.filter((l) => l.date >= today()).flatMap((l) => ["BEGIN:VEVENT", `UID:${l.id}@homeseed.jelyx.app`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${l.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(l.date, 1).replace(/-/g, "")}`, `SUMMARY:${ics(l.title)}`, `DESCRIPTION:${ics(`${hrs(l.minutes)}. ${l.description}`)}`, "TRANSP:TRANSPARENT", "END:VEVENT"]);
    save("homeseed.ics", "text/calendar", ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Homeseed//ES", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n");
  };
  const exportAll = () => save(`homeseed-${today()}.json`, "application/json", JSON.stringify({ familia: s.family, hijos: s.children, materias: s.subjects, planes: s.plans, lecciones: s.lessons, diario: s.journal }, null, 2));
  const wipe = async () => {
    if (!confirm("Se borrarán tus planes, diario y fotos para siempre. ¿Continuar?")) return;
    setBusy(true);
    try {
      const photos = s.journal.flatMap((e) => e.photos);
      for (let i = 0; i < photos.length; i += 500) { const { error } = await supabase.storage.from("homeseed-photos").remove(photos.slice(i, i + 500)); if (error) throw error; }
      const { error } = await supabase.from("homeseed_families").delete().eq("id", s.family.id);
      if (error) throw error;
      await supabase.auth.signOut({ scope: "local" });
      localStorage.removeItem("homeseed-timer"); localStorage.removeItem("homeseed-draft");
      location.href = "/";
    } catch { setBusy(false); toast.error("No se pudo borrar todo. Inténtalo otra vez."); }
  };
  const removeKid = (id: string, n: string) => { if (confirm(`¿Quitar a ${n}? Sus lecciones se conservan.`)) void s.remove("children", id); };

  return (
    <>
      <header className="page-head"><h1 className="h1">Ajustes</h1></header>
      <div className="narrow">
        <section className="card pad stack-s"><h2 className="h2">Cuenta</h2>
          {s.user.anonymous ? <><p className="muted">Tu plan solo vive en este dispositivo. Guárdalo para no perderlo y abrirlo en cualquier otro.</p><button className="btn" onClick={() => signInWithGoogle().catch(() => toast.error("No se pudo abrir Google. Inténtalo otra vez."))}>Guardar con Google</button></>
            : <div className="between"><span>{s.user.email}</span><button className="btn-text" onClick={() => void supabase.auth.signOut({ scope: "local" }).then(() => { location.href = "/"; })}>Cerrar sesión</button></div>}
        </section>
        <section className="card pad stack-s"><h2 className="h2">Mis peques</h2>
          {s.children.map((c) => <div className="kid" key={c.id}><input className="input" aria-label="Nombre" defaultValue={c.name} maxLength={40} onBlur={(e) => { const v = e.target.value.trim(); if (!v) e.target.value = c.name; else if (v !== c.name) void s.update("children", c.id, { name: v }); }} />
            <Stepper label="Edad" value={c.age} onChange={(age) => void s.update("children", c.id, { age })} min={2} max={18} step={1} format={(n) => `${n} años`} />
            {s.children.length > 1 && <button className="icon-btn danger" aria-label={`Quitar a ${c.name}`} onClick={() => removeKid(c.id, c.name)}><Trash2 size={18} /></button>}</div>)}
          <form className="kid" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { void s.add("children", { name: name.trim(), age: 7 }); setName(""); } }}><input className="input" aria-label="Nombre nuevo" placeholder="Agregar otro" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /><button className="btn btn-soft" disabled={!name.trim()}><Plus size={17} />Agregar</button></form>
        </section>
        <section className="card pad stack"><h2 className="h2">Ritmo</h2>
          <div className="stack-s"><p className="label">Horas al día para planes nuevos</p><Stepper label="Horas al día" value={s.family.hours_per_day} onChange={(hours_per_day) => void s.updateFamily({ hours_per_day })} min={0.5} max={8} step={0.5} format={(h) => hrs(h * 60)} /></div>
          <div className="stack-s"><p className="label">Días de escuela</p><DayPicker value={s.family.school_days} onChange={(school_days) => void s.updateFamily({ school_days })} /></div>
          <label className="stack-s"><span className="label">Meta de horas al año <span className="muted">(opcional)</span></span><input className="input" inputMode="numeric" placeholder="Por ejemplo, 900" value={goal} onChange={(e) => setGoal(e.target.value.replace(/\D/g, "").slice(0, 4))} onBlur={() => { const n = Math.min(3000, Number(goal)) || null; setGoal(n?.toString() ?? ""); if (n !== s.family.year_goal_hours) void s.updateFamily({ year_goal_hours: n }); }} /></label>
        </section>
        <section className="card pad stack-s"><h2 className="h2">Color</h2><div className="themes" role="radiogroup" aria-label="Color">{THEMES.map(([id, label, c]) => <button key={id} role="radio" aria-checked={s.family.theme === id} onClick={() => void s.updateFamily({ theme: id })}><i style={{ background: c }} />{label}</button>)}</div></section>
        {shares.length > 0 && <section className="card pad stack-s"><h2 className="h2">Enlaces compartidos</h2><p className="muted">Cualquiera que tenga el enlace puede ver ese plan.</p>
          <ul className="plans">{shares.map((x) => { const label = `${fmt(x.start_date, { day: "numeric", month: "short" })} al ${fmt(x.end_date, { day: "numeric", month: "short", year: "numeric" })}`; return (
            <li key={x.code}><a className="row-text" href={`/p/${x.code}`} target="_blank" rel="noopener noreferrer"><span className="row-title">{label}</span></a><button className="icon-btn danger" aria-label={`Desactivar enlace del ${label}`} onClick={() => void unshare(x.code)}><Trash2 size={18} /></button></li>); })}</ul></section>}
        <section className="card pad stack-s"><h2 className="h2">Tus datos</h2>
          <button className="btn-text" onClick={calendar}><CalendarPlus size={18} />Pasar a Google Calendar o Apple (.ics)</button>
          <button className="btn-text" onClick={exportAll}><Download size={18} />Descargar todo</button>
          <button className="btn-text danger" disabled={busy} onClick={() => void wipe()}><Trash2 size={18} />{busy ? "Borrando…" : "Borrar mi información"}</button>
        </section>
      </div>
    </>
  );
}
