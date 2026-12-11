import type { Metadata } from "next";
import { Geist, Cinzel } from "next/font/google";
import { getLang } from "@/lib/auth";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "IXBAL AEGIS — El escudo inteligente de la justicia",
  description: "Inteligencia jurídica preventiva multiagente.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${geist.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
