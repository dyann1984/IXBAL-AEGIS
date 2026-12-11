import { Logo } from "@/components/Logo";
import { PasswordFlow } from "@/components/PasswordFlow";
import { getPublicConfig } from "@/lib/env";

export default function Page() {
  const cfg = getPublicConfig();
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="panel w-full max-w-md space-y-5 p-8">
        <Logo variant="compact" className="mx-auto h-12" />
        <h1 className="font-display text-2xl gold-text">Confirmación de cuenta</h1>
        <PasswordFlow mode="confirm" url={cfg.supabaseUrl} anonKey={cfg.supabaseAnonKey} />
      </div>
    </main>
  );
}
