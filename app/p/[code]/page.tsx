import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CopyPlan } from "@/components/copy-plan";
import { Logo } from "@/components/plant";
import { hrs } from "@/lib/dates";
import { colorOf } from "@/lib/plan";
import { daysOf, describe } from "@/lib/share";
import { getShared } from "./data";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const plan = await getShared((await params).code).catch(() => null);
  const robots = { index: false };
  if (!plan) return { title: "Plan compartido", robots };
  const d = describe(plan);
  const description = `${d.subjects}. ${d.ages ? `${d.ages}. ` : ""}Ábrelo y úsalo con tu familia.`;
  return { title: d.title, description, robots, openGraph: { title: d.title, description, locale: "es_MX", type: "website", siteName: "Homeseed" }, twitter: { card: "summary_large_image" } };
}

export default function SharedPage({ params }: Props) {
  return (
    <div className="landing"><header className="top"><Link href="/"><Logo /></Link></header>
      <Suspense fallback={<div className="center"><div className="seedling" aria-label="Cargando" /></div>}><Shared params={params} /></Suspense>
    </div>
  );
}

async function Shared({ params }: Props) {
  await connection(); // sin esto, la consulta cancelada al prerenderizar parecería un error real
  let plan;
  try { plan = await getShared((await params).code); }
  catch { return <main className="center"><p>No pudimos cargar este plan. Recarga la página en un momento.</p></main>; }
  if (!plan) return <main className="center"><p>Este enlace ya no está disponible.</p><Link className="btn" href="/empezar">Crear mi propio plan</Link></main>;
  const d = describe(plan);
  return (
    <main className="shared">
      <h1 className="h1">{d.title}</h1>
      <p className="lead">{d.subjects}{d.ages && `. ${d.ages}`}</p>
      <CopyPlan plan={plan} />
      {daysOf(plan).map((day, i) => (
        <section key={day}><h2 className="h2">Día {i + 1}</h2>
          <ul className="rows card">{plan.lessons.filter((l) => l.day === day).map((l, j) => (
            <li key={j}><details><summary><span className="row-title">{l.title}</span><span className="row-meta"><i style={{ background: colorOf(l.color) }} />{l.subject}, {hrs(l.minutes)}</span></summary>
              {l.description && <p>{l.description}</p>}{l.materials && <p className="muted">Materiales: {l.materials}</p>}</details></li>))}</ul>
        </section>
      ))}
      <p className="muted">Lo compartió una familia que usa Homeseed. Revisa que las actividades sean adecuadas para tus peques.</p>
    </main>
  );
}
