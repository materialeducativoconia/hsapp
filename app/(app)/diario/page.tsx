"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { JournalForm, MOODS, usePhotoUrls } from "@/components/journal";
import { longDay, today } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export default function Journal() {
  const s = useStore();
  const [date, setDate] = useState(today());
  const [show, setShow] = useState(30);
  const entries = [...s.journal].sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at));
  const visible = entries.slice(0, show);
  const urls = usePhotoUrls(visible.flatMap((e) => e.photos));
  const del = async (id: string) => {
    const row = await s.remove("journal", id);
    if (!row) return;
    let undone = false;
    // las fotos se borran solo cuando ya no se puede deshacer
    const purge = () => { if (!undone && row.photos.length) void supabase.storage.from("homeseed-photos").remove(row.photos); };
    toast("Recuerdo eliminado", { action: { label: "Deshacer", onClick: () => { undone = true; void s.add("journal", row); } }, onDismiss: purge, onAutoClose: purge });
  };
  return (
    <>
      <header className="page-head"><div><h1 className="h1">Diario</h1><p className="muted">Una frase hoy, un tesoro en unos años.</p></div>
        <input className="input" style={{ width: "auto" }} type="date" aria-label="Fecha del recuerdo" max={today()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></header>
      <div className="narrow">
        <div className="card pad"><JournalForm date={date} /></div>
        {visible.map((e) => (
          <article key={e.id} className="entry">
            <header className="between"><div><b>{longDay(e.date)}</b>{e.mood && <span className="muted">, {MOODS[e.mood - 1].toLowerCase()}</span>}</div>
              <button className="icon-btn" aria-label="Eliminar recuerdo" onClick={() => void del(e.id)}><Trash2 size={17} /></button></header>
            {e.body && <p>{e.body}</p>}
            {e.photos.length > 0 && <div className="photos">{e.photos.map((p) => urls[p]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={p} src={urls[p]} alt={`Foto del ${longDay(e.date)}`} loading="lazy" /> : <span key={p} className="ph" />)}</div>}
          </article>
        ))}
        {entries.length > show && <button className="btn btn-soft" onClick={() => setShow(show + 30)}>Ver anteriores</button>}
      </div>
    </>
  );
}
