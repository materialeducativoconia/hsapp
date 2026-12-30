"use client";
import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export const MOODS = ["Difícil", "Normal", "Bien", "Increíble"];

async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("imagen"))), "image/jpeg", 0.82));
}

export function JournalForm({ date, compact, onSaved }: { date: string; compact?: boolean; onSaved?: () => void }) {
  const s = useStore();
  const [mood, setMood] = useState<number | null>(null);
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const open = !compact || mood !== null || body || files.length > 0;

  const save = async () => {
    setBusy(true);
    const photos: string[] = [];
    try {
      for (const f of files) {
        const path = `${s.family.id}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from("homeseed-photos").upload(path, await shrink(f.file), { contentType: "image/jpeg" });
        if (error) throw error;
        photos.push(path);
      }
    } catch { if (photos.length) await supabase.storage.from("homeseed-photos").remove(photos); setBusy(false); return void toast.error("No se pudo subir la foto. Prueba con otra o inténtalo más tarde."); }
    const ok = await s.add("journal", { date, body: body.trim(), mood, photos, child_ids: s.children.map((c) => c.id) });
    setBusy(false);
    if (!ok) return;
    files.forEach((f) => URL.revokeObjectURL(f.url));
    setMood(null); setBody(""); setFiles([]); toast.success("Guardado en tu diario"); onSaved?.();
  };
  return (
    <div className="stack-s">
      <div className="moods" role="radiogroup" aria-label="Ánimo">{MOODS.map((m, i) => <button type="button" key={m} role="radio" aria-checked={mood === i + 1} onClick={() => setMood(mood === i + 1 ? null : i + 1)}>{m}</button>)}</div>
      <textarea className="input" rows={open ? 3 : 1} maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Un momento que quieras recordar" aria-label="Diario" />
      {files.length > 0 && <div className="thumbs">{files.map((f, i) => <div key={f.url}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.url} alt="" /><button type="button" aria-label="Quitar foto" onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}><X size={14} /></button></div>)}</div>}
      <div className="between">
        <button type="button" className="btn-text" onClick={() => input.current?.click()}><ImagePlus size={18} />Foto</button>
        <input ref={input} hidden type="file" accept="image/*" multiple onChange={(e) => { const fs = [...(e.target.files ?? [])].slice(0, 6 - files.length); setFiles((x) => [...x, ...fs.map((file) => ({ file, url: URL.createObjectURL(file) }))]); e.target.value = ""; }} />
        {open && <button type="button" className="btn" disabled={busy || (!mood && !body.trim() && !files.length)} onClick={() => void save()}>{busy ? "Guardando…" : "Guardar"}</button>}
      </div>
    </div>
  );
}

export function usePhotoUrls(paths: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.join("|");
  useEffect(() => {
    if (!key) return;
    void supabase.storage.from("homeseed-photos").createSignedUrls(key.split("|"), 3600).then(({ data }) => {
      if (data) setUrls(Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path!, d.signedUrl!])));
    });
  }, [key]);
  return urls;
}
