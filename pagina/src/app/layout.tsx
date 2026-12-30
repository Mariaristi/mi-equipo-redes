import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Mona_Sans, Urbanist } from "next/font/google";
import "./globals.css";

const urbanist = Urbanist({ variable: "--fuente-panel", subsets: ["latin"] });
// Solo para ganchos y portadas: la palabra clave en cursiva con serif, como pide el manual de marca.
const serif = DM_Serif_Display({ variable: "--fuente-gancho", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
// Las historias ya aprobadas se dibujaron con esta letra: se mantiene para que no cambien.
const mona = Mona_Sans({ variable: "--fuente-historia", subsets: ["latin"], axes: ["wdth"], preload: false });

export const metadata: Metadata = {
  title: "Mi equipo",
  description: "Tu equipo de contenido para TikTok, Instagram y LinkedIn.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#fff7fa", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${urbanist.variable} ${serif.variable} ${mona.variable}`}>
      <body>{children}</body>
    </html>
  );
}
