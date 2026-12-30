"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { finishTransfer, supabase } from "@/lib/supabase";

export default function Callback() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void (async () => {
      const denied = new URLSearchParams(location.search).get("error");
      // supabase-js canjea el código de la URL antes de resolver getSession
      const { data } = await supabase.auth.getSession();
      if (denied || !data.session) return setFailed(true);
      try { if (!(await finishTransfer())) toast.error("El enlace para guardar tu plan venció. Vuelve a intentarlo desde Ajustes."); }
      catch { return setFailed(true); }
      router.replace("/hoy");
    })();
  }, [router]);
  return failed
    ? <div className="center"><p>No se completó el acceso con Google.</p><Link className="btn" href="/">Volver</Link></div>
    : <div className="center"><div className="seedling" aria-label="Entrando" /></div>;
}
