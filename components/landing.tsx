"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { signInWithGoogle, supabase } from "@/lib/supabase";
import { colorOf } from "@/lib/plan";
import { Plant } from "./plant";
import { LessonRow } from "./ui";

export function SignIn() {
  return <button className="btn-text" onClick={() => signInWithGoogle().catch(() => toast.error("No se pudo abrir Google. Inténtalo otra vez."))}>Entrar con Google</button>;
}
/** Quien ya tiene plan va directo a su día. */
export function Returning() {
  const router = useRouter();
  useEffect(() => { void supabase.auth.getSession().then(({ data }) => { if (data.session) router.replace("/hoy"); }); }, [router]);
  return null;
}

const DEMO = [
  { id: "a", subject: "Matemáticas", color: 0, title: "Fracciones con una quesadilla", minutes: 40 },
  { id: "b", subject: "Ciencias", color: 1, title: "Haz llover dentro de un frasco", minutes: 40 },
  { id: "c", subject: "Lectura", color: 2, title: "Cambien el final del cuento", minutes: 40 },
];
export function Landing() {
  const [done, setDone] = useState<Record<string, boolean>>({ a: true });
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 120); return () => clearTimeout(t); }, []);
  const base: Record<string, number> = { a: 0.7, b: 0.55, c: 0.7 };
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>Tú eliges los temas. La semana se arma sola.</h1>
        <p>Dinos la edad de tus hijos, qué quieren aprender y cuántas horas tienen. Homeseed escribe cada lección y guarda su avance.</p>
        <Link className="btn btn-lg" href="/empezar">Crear mi plan</Link>
        <small>Gratis para empezar, sin registro.</small>
      </div>
      <div className="demo">
        <div className="demo-garden">
          {DEMO.map((d) => <div key={d.id}><Plant size={118} variant={d.color + 1} color={colorOf(d.color)} progress={on ? (done[d.id] ? 1 : base[d.id]) : 0} /><span>{d.subject}</span></div>)}
        </div>
        <div className="demo-list">
          <p className="label">Pruébalo: marca una lección</p>
          <ul className="rows">{DEMO.map((d) => (
            <LessonRow key={d.id} lesson={{ ...d, actual_minutes: null, done: !!done[d.id] }} subject={{ name: d.subject, color: d.color }} onToggle={() => setDone((x) => ({ ...x, [d.id]: !x[d.id] }))} />
          ))}</ul>
        </div>
      </div>
    </section>
  );
}
