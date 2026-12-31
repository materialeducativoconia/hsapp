"use client";
import { CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Sheet, Stepper } from "./ui";
import { addDays, today } from "@/lib/dates";
import type { SharedPlan } from "@/lib/share";
import { copyPlan, loadFamily } from "@/lib/store";
import { ensureSession, supabase } from "@/lib/supabase";
import type { Family } from "@/lib/types";

export function CopyPlan({ plan }: { plan: SharedPlan }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="btn btn-lg" onClick={() => setOpen(true)}><CalendarPlus size={18} />Usar este plan</button>
    <Sheet open={open} onClose={() => setOpen(false)} title="Usar este plan"><Form plan={plan} /></Sheet>
  </>;
}

function Form({ plan }: { plan: SharedPlan }) {
  const router = useRouter();
  const [family, setFamily] = useState<Family | null | undefined>(undefined); // undefined: aún no se sabe
  const [failed, setFailed] = useState(false);
  const [start, setStart] = useState(today());
  const [age, setAge] = useState(Math.min(18, plan.ages[0] ?? 7));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const f = data.session ? await loadFamily() : null;
        if (f) {
          // empieza donde termina lo que ya tiene planeado
          const last = await supabase.from("homeseed_lessons").select("date").eq("family_id", f.id).order("date", { ascending: false }).limit(1);
          if (last.error) throw last.error;
          if (last.data[0]?.date >= today()) setStart(addDays(last.data[0].date, 1));
        }
        setFamily(f);
      } catch { setFailed(true); }
    })();
  }, []);

  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await ensureSession();
      const first = await copyPlan(plan, start, age);
      if (family) toast.success(`${plan.lessons.length} lecciones agregadas a tu plan`);
      router.push(family ? `/plan?dia=${first}` : "/hoy?bienvenida=1");
    } catch { setBusy(false); toast.error("No se pudo copiar el plan. Inténtalo otra vez."); }
  };

  if (failed) return <p>No pudimos revisar tu cuenta. Cierra e inténtalo otra vez.</p>;
  if (family === undefined) return <div className="seedling" aria-label="Cargando" />;
  return (
    <form className="stack" onSubmit={(e) => void go(e)}>
      <p className="muted">{family ? "Se agrega a lo que ya tienes, en tus días de escuela." : "Sin registro. Tendrás tu propia copia y podrás cambiar lo que quieras."}</p>
      {!family && <div className="stack-s"><p className="label">Edad de tu peque</p><Stepper label="Edad" value={age} onChange={setAge} min={2} max={18} step={1} format={(n) => `${n} años`} /><p className="muted">Si son varios, agrega a los demás después en Ajustes.</p></div>}
      <label className="stack-s"><span className="label">Empieza</span><input className="input" type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></label>
      <button className="btn btn-lg" disabled={busy}>{busy ? "Copiando…" : "Agregar a mi plan"}</button>
    </form>
  );
}
