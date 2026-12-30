"use client";
import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MOODS, usePhotoUrls } from "@/components/journal";
import { fmt, hrs, monthEnd, monthStart, today } from "@/lib/dates";
import { spent, stats } from "@/lib/stats";
import { useStore } from "@/lib/store";

export default function Report() {
  const s = useStore();
  const [from, setFrom] = useState(monthStart(today()));
  const [to, setTo] = useState(monthEnd(today()));
  const [kid, setKid] = useState("");
  const [journal, setJournal] = useState(true);
  useEffect(() => { const q = new URLSearchParams(location.search); const a = q.get("desde"), b = q.get("hasta"), ok = /^\d{4}-\d\d-\d\d$/; if (a && b && ok.test(a) && ok.test(b)) { setFrom(a); setTo(b); } }, []);
  const lessons = s.lessons.filter((l) => l.date >= from && l.date <= to && (!kid || !l.child_ids.length || l.child_ids.includes(kid))).sort((a, b) => a.date.localeCompare(b.date) || a.position - b.position);
  const r = stats(lessons, s.subjects);
  const entries = journal ? s.journal.filter((e) => e.date >= from && e.date <= to).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const urls = usePhotoUrls(entries.flatMap((e) => e.photos));
  const kids = kid ? s.children.filter((c) => c.id === kid) : s.children;
  const d = (x: string) => fmt(x, { day: "numeric", month: "long", year: "numeric" });
  const worked = lessons.filter((l) => spent(l) > 0);
  return (
    <div className="report">
      <div className="report-tools no-print"><Link className="icon-btn" href="/progreso" aria-label="Volver"><ArrowLeft size={20} /></Link>
        <input className="input" type="date" aria-label="Desde" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /><input className="input" type="date" aria-label="Hasta" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
        {s.children.length > 1 && <select className="input" aria-label="Estudiante" value={kid} onChange={(e) => setKid(e.target.value)}><option value="">Todos</option>{s.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
        <label className="tick"><input type="checkbox" checked={journal} onChange={(e) => setJournal(e.target.checked)} />Incluir diario</label>
        <button className="btn" onClick={() => print()}><Printer size={17} />Imprimir o PDF</button></div>
      <article className="paper">
        <h1 className="h1">Reporte de aprendizaje</h1><p>{kids.map((c) => `${c.name} (${c.age} años)`).join(", ")}<br />Del {d(from)} al {d(to)}</p>
        <dl className="stats"><div><dt>Días de escuela</dt><dd>{r.days}</dd></div><div><dt>Horas</dt><dd>{hrs(r.minutes)}</dd></div><div><dt>Lecciones</dt><dd>{r.done}</dd></div></dl>
        <h2 className="h2">Por materia</h2><table><thead><tr><th>Materia</th><th>Lecciones</th><th>Tiempo</th></tr></thead><tbody>{r.rows.map((x) => <tr key={x.id ?? "g"}><td>{x.name}</td><td>{x.done} de {x.total}</td><td>{hrs(x.minutes)}</td></tr>)}</tbody></table>
        <h2 className="h2">Lo que trabajamos</h2><table><thead><tr><th>Fecha</th><th>Lección</th><th>Tiempo</th></tr></thead><tbody>{worked.map((l) => <tr key={l.id}><td>{fmt(l.date, { day: "numeric", month: "short" })}</td><td>{l.title}<br /><small>{s.subjects.find((x) => x.id === l.subject_id)?.name}{l.notes && `. ${l.notes}`}</small></td><td>{hrs(spent(l))}</td></tr>)}</tbody></table>
        {!worked.length && <p className="muted">Aún no hay lecciones completadas en estas fechas.</p>}
        {entries.length > 0 && <><h2 className="h2">Diario</h2>{entries.map((e) => <section key={e.id} className="entry"><b>{d(e.date)}{e.mood && `, ${MOODS[e.mood - 1].toLowerCase()}`}</b>{e.body && <p>{e.body}</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="photos">{e.photos.map((p) => urls[p] && <img key={p} src={urls[p]} alt="" />)}</div></section>)}</>}
      </article>
    </div>
  );
}
