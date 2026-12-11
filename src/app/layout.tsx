import type { Metadata } from "next";
import localFont from "next/font/local";
import { getLang } from "@/lib/auth";
import "./globals.css";

const geist = localFont({
  src: "./fonts/Geist.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMono.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const cinzel = localFont({
  src: "./fonts/Cinzel.woff2",
  variable: "--font-cinzel",
  weight: "500 700",
});

export const metadata: Metadata = {
  title: "IXBAL AEGIS — El escudo inteligente de la justicia",
  description: "Plataforma jurídica preventiva multiagente con verificación documental y cronología forense.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${geist.variable} ${geistMono.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="stone-texture min-h-full bg-obsidian text-ivory selection:bg-gold/30 selection:text-ivory">
        {children}
      </body>
    </html>
  );
}
