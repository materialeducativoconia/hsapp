"use client";
import { BookHeart, CalendarDays, Settings2, Sprout, Square, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTimer } from "@/components/lesson-sheet";
import { Logo } from "@/components/plant";
import { StoreProvider } from "@/lib/store";

const NAV = [["/hoy", "Hoy", Sun], ["/plan", "Plan", CalendarDays], ["/diario", "Diario", BookHeart], ["/progreso", "Progreso", Sprout], ["/ajustes", "Ajustes", Settings2]] as const;

function TimerPill() {
  const t = useTimer();
  if (!t.lesson) return null;
  return <button className="timer" onClick={() => void t.stop()} aria-label={`Terminar cronómetro de ${t.lesson.title}`}><Square size={13} fill="currentColor" /><b>{t.clock}</b><span>{t.lesson.title}</span></button>;
}
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const bare = path === "/peque" || path === "/reporte";
  return (
    <StoreProvider>
      {bare ? children : (
        <div className="shell">
          <nav className="nav" aria-label="Principal"><Logo />{NAV.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}><Icon size={21} /><span>{label}</span></Link>
          ))}</nav>
          <main className="page">{children}</main>
          <TimerPill />
        </div>
      )}
    </StoreProvider>
  );
}
