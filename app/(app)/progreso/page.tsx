"use client";
import { ChevronLeft, ChevronRight, FileText, Share2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Plant } from "@/components/plant";
import { ShareSheet } from "@/components/share-sheet";
import { Seg } from "@/components/ui";
import { gardenCard } from "@/lib/card";
import { addDays, addMonths, cap, fmt, hrs, monthEnd, monthStart, today, weekStart } from "@/lib/dates";
import { colorOf } from "@/lib/plan";
import { spent, stats } from "@/lib/stats";
import { useStore } from "@/lib/store";

export default function Progress() {
  const s = useStore();
  const [view, setView] = useState<"week" | "month">("week");
  const [at, setAt] = useState(today());
  const [kid, setKid] = useState<string | null>(null);
  const [share, setShare] = useState(false);
  const garden = useRef<HTMLElement>(null);
  const from = view === "week" ? weekStart(at) : monthStart(at);
  const to = view === "week" ? addDays(from, 6) : monthEnd(at);
  const mine = s.lessons.filter((l) => !kid || !l.child_ids.length || l.child_ids.includes(kid));
  const r = stats(mine.filter((l) => l.date >= from && l.date <= to), s.subjects);
  const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
  const year = today().slice(0, 4);
  const yearMin = mine.filter((l) => l.date.startsWith(year)).reduce((a, l) => a + spent(l), 0);
  const max = Math.max(1, ...r.rows.map((x) => Math.max(x.planned, x.minutes)));
  const period = view === "week" ? `${fmt(from, { day: "numeric", month: "short" })} al ${fmt(to, { day: "numeric", month: "short" })}` : cap(fmt(at, { month: "long", year: "numeric" }));
  const draw = () => {
    const svgs = garden.current!.querySelectorAll<SVGSVGElement>(".plant");
    return gardenCard(view === "week" ? "Así creció nuestra semana" : "Así creció nuestro mes", `${period}, aprendiendo en casa`,
      r.rows.map((x, i) => ({ svg: svgs[i], name: x.name, note: `${x.done} de ${x.total}` })),
      [[r.done === 1 ? "lección" : "lecciones", String(r.done)], ["de aprendizaje", hrs(r.minutes)], [r.days === 1 ? "día de escuela" : "días de escuela", String(r.days)]]);
  };
  return (
    <>
      <header className="page-head"><div><h1 className="h1">{period}</h1><p className="muted">{r.total ? `${r.done} de ${r.total} lecciones` : "Sin lecciones en este periodo"}</p></div>
        <Link className="btn btn-soft" href={`/reporte?desde=${from}&hasta=${to}`}><FileText size={17} />Reporte</Link></header>
      <div className="bar"><Seg label="Periodo" value={view} onChange={setView} options={[["week", "Semana"], ["month", "Mes"]]} />
        <div className="bar-nav"><button className="icon-btn" aria-label="Anterior" onClick={() => setAt(view === "week" ? addDays(at, -7) : addMonths(at, -1))}><ChevronLeft size={20} /></button><button className="btn-text" onClick={() => setAt(today())}>Hoy</button><button className="icon-btn" aria-label="Siguiente" onClick={() => setAt(view === "week" ? addDays(at, 7) : addMonths(at, 1))}><ChevronRight size={20} /></button></div>
        {s.children.length > 1 && <div className="chips"><button className="chip" aria-pressed={!kid} onClick={() => setKid(null)}>Todos</button>{s.children.map((c) => <button key={c.id} className="chip" aria-pressed={kid === c.id} onClick={() => setKid(c.id)}>{c.name}</button>)}</div>}
      </div>
      {r.total > 0 ? <>
        <section className="big-garden card" ref={garden}><div className="garden-row">{r.rows.map((x, i) => <div key={x.id ?? "g"}><Plant size={104} color={colorOf(x.color)} variant={i} progress={x.done / x.total} /><span>{x.name}</span><small>{x.done} de {x.total}</small></div>)}</div>
          {r.done > 0 && <button className="btn-text" onClick={() => setShare(true)}><Share2 size={17} />Compartir nuestro jardín</button>}</section>
        <dl className="stats"><div><dt>Completado</dt><dd>{pct}%</dd></div><div><dt>Tiempo</dt><dd>{hrs(r.minutes)}</dd><small>de {hrs(r.planned)}</small></div><div><dt>Días de escuela</dt><dd>{r.days}</dd></div></dl>
        <section className="card pad"><h2 className="h2">Tiempo por materia</h2>
          <table className="bars"><thead className="sr"><tr><th>Materia</th><th>Avance</th><th>Tiempo hecho y planeado</th></tr></thead><tbody>{r.rows.map((x) => (
            <tr key={x.id ?? "g"} title={`${x.name}: ${hrs(x.minutes)} de ${hrs(x.planned)} planeadas`}><th scope="row">{x.name}</th><td className="track-cell" aria-hidden="true"><i style={{ width: `${(x.planned / max) * 100}%` }} /><b style={{ width: `${(x.minutes / max) * 100}%`, background: colorOf(x.color) }} /></td><td>{hrs(x.minutes)} <span className="muted">/ {hrs(x.planned)}</span></td></tr>))}</tbody></table>
        </section>
      </> : <div className="empty card"><p>Cuando marques lecciones, aquí verás crecer el jardín.</p><Link className="btn" href="/plan">Ir al plan</Link></div>}
      {s.family.year_goal_hours ? <section className="card pad stack-s"><div className="between"><b>Meta de {year}</b><span>{hrs(yearMin)} de {s.family.year_goal_hours} h</span></div><div className="track"><i style={{ transform: `scaleX(${Math.min(1, yearMin / 60 / s.family.year_goal_hours)})` }} /></div></section>
        : <p className="muted">¿Tu estado o país pide un mínimo de horas? <Link className="link" href="/ajustes">Agrega tu meta anual</Link>.</p>}
      <ShareSheet open={share} onClose={() => setShare(false)} title="Compartir nuestro jardín" fileName={`homeseed-jardin-${from}`} draw={draw} />
    </>
  );
}
