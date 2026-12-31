"use client";
import { Copy, Download, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Sheet } from "./ui";
import type { SharedPlan } from "@/lib/share";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

type Props = {
  title: string; fileName: string; draw: () => Promise<Blob>;
  /** Si viene, también se puede publicar el plan con un enlace. */
  link?: { from: string; to: string; build: (ages: number[]) => SharedPlan };
};

export function ShareSheet({ open, onClose, ...rest }: Props & { open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title={rest.title}><Body {...rest} /></Sheet>;
}

const quiet = (e: unknown) => { if ((e as Error)?.name !== "AbortError") toast.error("No se pudo compartir. Descarga la imagen o copia el enlace."); };

function Body({ fileName, draw, link }: Props) {
  // la imagen se prepara al abrir: Safari exige compartir justo en el toque
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url = "", gone = false;
    draw().then((b) => {
      if (gone) return;
      url = URL.createObjectURL(b);
      setImage({ file: new File([b], `${fileName}.png`, { type: "image/png" }), url });
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const canShare = !!image && !!navigator.canShare?.({ files: [image.file] });

  return (
    <div className="stack">
      <div className="stack-s">
        {failed ? <p className="muted">No se pudo preparar la imagen. Cierra e inténtalo otra vez.</p>
          // eslint-disable-next-line @next/next/no-img-element
          : image ? <img className="share-img" src={image.url} alt="Vista previa de la imagen para compartir" /> : <div className="share-img" aria-busy="true" />}
        <p className="muted">Revisa la imagen antes de publicarla. Los títulos aparecen tal como los escribiste.</p>
        <div className="actions">
          {canShare && <button className="btn" onClick={() => void navigator.share({ files: [image.file] }).catch(quiet)}><Share2 size={17} />Compartir imagen</button>}
          {image && <a className={canShare ? "btn btn-soft" : "btn"} href={image.url} download={image.file.name}><Download size={17} />Descargar</a>}
        </div>
      </div>
      {link && <PlanLink {...link} />}
    </div>
  );
}

function PlanLink({ from, to, build }: NonNullable<Props["link"]>) {
  const s = useStore();
  const [ages, setAges] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    const { data, error } = await supabase.from("homeseed_shares").upsert(
      { family_id: s.family.id, start_date: from, end_date: to, data: build(ages ? s.children.map((c) => c.age) : []) },
      { onConflict: "family_id,start_date,end_date" }).select("code").single();
    setBusy(false);
    if (error) return void toast.error("No se pudo crear el enlace. Inténtalo otra vez.");
    setUrl(`${location.origin}/p/${data.code}`);
  };
  const text = "Este es nuestro plan de homeschool. Puedes verlo y usarlo con tu familia:";
  return (
    <section className="card pad stack-s">
      <h3 className="h2">Que otra mamá lo use</h3>
      {url ? <>
        <input className="input" readOnly aria-label="Enlace del plan" value={url} onFocus={(e) => e.target.select()} />
        <div className="chips">
          <a className="chip" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className="chip" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
          <button className="chip" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Enlace copiado"), () => toast.error("No se pudo copiar. Selecciona el enlace y cópialo."))}><Copy size={16} />Copiar</button>
          {typeof navigator.share === "function" && <button className="chip" onClick={() => void navigator.share({ text, url }).catch(quiet)}><Share2 size={16} />Más</button>}
        </div>
        <p className="muted">Puedes desactivarlo cuando quieras en Ajustes.</p>
      </> : <>
        <p className="muted">Crea un enlace con las lecciones completas. Quien lo abra puede copiarlas a su propio plan. No incluye nombres de tus peques, notas, diario ni fotos, salvo lo que hayas escrito dentro de una lección.</p>
        <label className="tick"><input type="checkbox" checked={ages} onChange={(e) => setAges(e.target.checked)} />Mostrar edades</label>
        <button className="btn btn-soft" disabled={busy} onClick={() => void create()}><Link2 size={17} />{busy ? "Creando…" : "Crear enlace"}</button>
      </>}
    </section>
  );
}
