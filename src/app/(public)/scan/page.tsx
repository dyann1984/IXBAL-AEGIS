import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ScannerPanel } from "@/components/ScannerPanel";

export const metadata = { title: "Escáner AEGIS · sesión temporal" };

export default async function ScanPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = (await searchParams) ?? {};
  const autoCamera = sp.cam === "1" || sp.cam === "true";
  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 md:p-8">
      <Link href="/" aria-label="IXBAL AEGIS"><Logo variant="compact" className="h-12 w-48" /></Link>
      <h1 className="font-display text-3xl gold-text">Escáner de documentos jurídicos</h1>
      <p className="max-w-3xl text-silver">Sesión temporal y aislada: fotografíe o cargue un documento, el texto se extrae en su navegador y el motor determinista lo analiza. No se guarda nada ni se comparte con otros visitantes. Use solo documentos sintéticos o suyos.</p>
      <ScannerPanel mode="transient" autoCamera={autoCamera} />
      <p className="text-xs text-silver/60">IXBAL AEGIS es orientación preventiva; no sustituye asesoría jurídica profesional.</p>
    </main>
  );
}