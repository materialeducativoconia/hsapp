"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Plant } from "@/components/plant";
import { LessonRow } from "@/components/ui";
import { today } from "@/lib/dates";
import { colorOf } from "@/lib/plan";
import { useStore } from "@/lib/store";

export default function Kids() {
  const s = useStore();
  const [kid, setKid] = useState(s.children[0]?.id);
  const i = Math.max(0, s.children.findIndex((c) => c.id === kid));
  const list = s.lessons.filter((l) => l.date === today() && (!l.child_ids.length || l.child_ids.includes(kid!))).sort((a, b) => a.position - b.position);
  const done = list.filter((l) => l.done).length;
  return (
    <main className="kids">
      <Link href="/hoy" className="icon-btn" aria-label="Salir del modo peques"><X size={24} /></Link>
      {s.children.length > 1 && <div className="chips">{s.children.map((c) => <button key={c.id} className="chip" aria-pressed={c.id === kid} onClick={() => setKid(c.id)}>{c.name}</button>)}</div>}
      <Plant size={190} color={colorOf(i)} variant={i + 1} progress={list.length ? done / list.length : 0} />
      <h1>{!list.length ? "Hoy es día libre" : done === list.length ? `¡Floreció, ${s.children[i]?.name}!` : `Hola, ${s.children[i]?.name}`}</h1>
      {list.length > 0 && <p>{done === list.length ? "Terminaste todo por hoy." : `Te ${list.length - done === 1 ? "falta 1" : `faltan ${list.length - done}`} para que florezca.`}</p>}
      <ul className="rows">{list.map((l) => <LessonRow big key={l.id} lesson={l} subject={s.subjects.find((x) => x.id === l.subject_id)} onToggle={() => void s.update("lessons", l.id, { done: !l.done })} />)}</ul>
    </main>
  );
}
