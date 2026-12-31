import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Lexend, Mona_Sans, Mynerve } from "next/font/google";
import "./globals.css";

// La letra de todo el panel: la más parecida, entre las gratis, a la del tablero que mandó de referencia.
const lexend = Lexend({ variable: "--fuente-panel", subsets: ["latin"] });
// Solo para ganchos y portadas: la palabra clave en cursiva con serif, como pide el manual de marca.
const serif = DM_Serif_Display({ variable: "--fuente-gancho", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
// Las historias ya aprobadas se dibujaron con esta letra: se mantiene para que no cambien.
const mona = Mona_Sans({ variable: "--fuente-historia", subsets: ["latin"], axes: ["wdth"], preload: false });
// Las notas a mano de tu libreta.
const mano = Mynerve({ variable: "--fuente-mano", subsets: ["latin"], weight: "400", preload: false });

export const metadata: Metadata = {
  title: "Mi equipo",
  description: "Tu equipo de contenido para TikTok, Instagram y LinkedIn.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#fbf8f6", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${lexend.variable} ${serif.variable} ${mona.variable} ${mano.variable}`}>
      <body>{children}</body>
    </html>
  );
}
