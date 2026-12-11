import { AppShell } from "@/components/AppShell";
import { getLang, requireUser } from "@/lib/auth";

// Every private route passes through this server-side authentication gate.
export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const lang = await getLang();
  return <AppShell lang={lang} email={user.email} localMode={user.devBypass} isDemo={user.isDemo}>{children}</AppShell>;
}
