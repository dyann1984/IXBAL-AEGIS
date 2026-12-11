import { AuthScreen } from "@/components/AuthScreen";
import { getLang } from "@/lib/auth";

export default async function Page() {
  return <AuthScreen mode="login" lang={await getLang()} />;
}
