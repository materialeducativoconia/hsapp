import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/plant";
export const metadata: Metadata = { title: "Privacidad" };
export default function Privacy() {
  return (
    <div className="landing"><header className="top"><Link href="/"><Logo /></Link></header>
      <main className="prose">
        <h1 className="h1">Privacidad, en claro</h1>
        <h2>Qué guardamos</h2><p>Los nombres o apodos y edades que escribes, tus planes, tu diario y tus fotos. Si entras con Google, también tu nombre, correo y foto de perfil. Puedes usar apodos.</p>
        <h2>Quién lo ve</h2><p>Solo tu cuenta puede abrirlo dentro de la app, salvo los planes que decidas compartir. Las fotos se guardan en privado. Homeseed usa Supabase para los datos y Vercel para el sitio, y comparte sistema de cuentas con Jelyx.</p>
        <h2>Si compartes un plan</h2><p>Las imágenes se crean en tu dispositivo. Al crear un enlace guardamos una copia de las lecciones que puede ver cualquiera que lo tenga. No incluye los nombres registrados, tus notas, tu diario ni tus fotos; las edades solo aparecen si tú lo eliges. Puedes desactivar el enlace en Ajustes, aunque otras familias conservan las copias que ya hicieron.</p>
        <h2>Qué recibe la IA</h2><p>Para escribir lecciones enviamos a DeepSeek las edades, materias, temas, duración y lo que escribas en “Algo que debamos saber”. No enviamos el campo de nombre, tu diario ni tus fotos. Evita poner datos personales en los temas o las notas.</p>
        <h2>Cómo borrarlo</h2><p>En Ajustes puedes descargar todo y borrar tu información de Homeseed al momento. Tu cuenta de Jelyx, si tienes una, no se elimina.</p>
      </main>
    </div>
  );
}
