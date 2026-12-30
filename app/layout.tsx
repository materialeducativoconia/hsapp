import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const font = Figtree({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL("https://homeseed.jelyx.app"),
  title: { default: "Homeseed: tu plan de homeschool, listo en minutos", template: "%s · Homeseed" },
  description: "Elige temas y horas. Homeseed arma la semana o el mes, reacomoda los días difíciles y guarda el avance de tus hijos.",
  openGraph: { title: "Homeseed", description: "Tu plan de homeschool, listo en minutos.", locale: "es_MX", type: "website" },
};
export const viewport: Viewport = { themeColor: "#f6f8f7", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={font.variable}>
      <body>{children}<Toaster position="top-center" toastOptions={{ className: "toast" }} /></body>
    </html>
  );
}
