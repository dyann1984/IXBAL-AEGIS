import { AuthScreen } from "@/components/AuthScreen";
import { getLang } from "@/lib/auth";

export default async function Page() {
  return <AuthScreen mode="register" lang={await getLang()} />;
}
