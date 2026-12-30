import type { Metadata } from "next";
import Link from "next/link";
import { Landing, Returning, SignIn } from "@/components/landing";
import { Logo } from "@/components/plant";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const FEATURES = [
  ["Los días difíciles no rompen el plan", "¿Fiebre, visita, cansancio? Un toque y todo lo pendiente se recorre o se reparte. Si te arrepientes, lo deshaces."],
  ["Todos tus hijos, un solo plan", "Agrega a cada uno con su edad. Las lecciones compartidas dicen cómo simplificar para el menor y retar al mayor."],
  ["Horas y asistencia sin llevar cuentas", "Marcas la lección y el tiempo se suma solo. Usa el cronómetro si necesitas minutos exactos."],
  ["Un diario que se vuelve portafolio", "Una foto y una frase al día. A fin de mes imprimes un reporte con horas, materias y recuerdos."],
  ["Modo peques", "Una pantalla grande y simple para que ellos mismos marquen lo que terminaron y vean crecer su planta."],
  ["Tus datos son tuyos", "Descarga todo cuando quieras y bórralo tú misma desde Ajustes, sin escribirle a nadie."],
];

export default function Home() {
  return (
    <div className="landing">
      <header className="top"><Logo /><SignIn /></header>
      <main>
        <Landing />
        <section className="features">
          <h2 className="h1">Hecho para la vida real en casa</h2>
          <div className="feature-grid">{FEATURES.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
        </section>
        <section className="closing">
          <h2 className="h1">Siembra tu primera semana</h2>
          <p>Tres preguntas. Sin registro y sin tarjeta.</p>
          <Link className="btn btn-lg" href="/empezar">Crear mi plan</Link>
        </section>
      </main>
      <footer className="foot"><span>Homeseed, de Jelyx</span><Link href="/privacidad">Privacidad</Link></footer>
      <Returning />
    </div>
  );
}
