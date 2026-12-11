"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { getBrowserClient } from "@/lib/supabase-browser";
import { dictionaries, type Lang } from "@/lib/i18n";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type Props = {
  mode: "login" | "register";
  lang: Lang;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  googleEnabled: boolean;
  microsoftEnabled: boolean;
};

export function AuthForm({ mode, lang, supabaseUrl, supabaseAnonKey, googleEnabled, microsoftEnabled }: Props) {
  const d = dictionaries[lang];
  const es = lang === "es";
  const router = useRouter();
  const configured = Boolean(supabaseUrl && supabaseAnonKey);
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const client = () => getBrowserClient(supabaseUrl!, supabaseAnonKey!);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!configured) return;
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) {
      setMsg(es ? "Correo inválido o contraseña menor a 8 caracteres." : "Invalid email or password shorter than 8 characters.");
      return;
    }
    setBusy(true);
    setMsg(null);
    const sb = client();
    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (error) return setMsg(es ? "Credenciales incorrectas." : "Incorrect credentials.");
      router.push("/dashboard");
      router.refresh();
    } else {
      const { error } = await sb.auth.signUp({
        ...parsed.data,
        options: { emailRedirectTo: `${location.origin}/dashboard` },
      });
      setBusy(false);
      setMsg(error ? (es ? "No se pudo crear la cuenta." : "Could not create the account.") : es ? "Revisa tu correo para confirmar la cuenta." : "Check your email to confirm the account.");
    }
  }

  /** Real Supabase sign-in with the public demo account (no bypass, no extra registration). */
  async function enterDemo() {
    if (!configured) return;
    setBusy(true);
    setMsg(null);
    const { error } = await client().auth.signInWithPassword({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    if (error) { setBusy(false); return setMsg(es ? "La demo no está disponible en este momento." : "The demo is not available right now."); }
    router.push("/dashboard");
    router.refresh();
  }

  async function recover(form: HTMLFormElement) {
    const email = String(new FormData(form).get("email") ?? "");
    if (!configured || !z.string().email().safeParse(email).success) {
      return setMsg(es ? "Escribe un correo válido primero." : "Enter a valid email first.");
    }
    await client().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/login` });
    // Same message regardless of account existence (no user enumeration).
    setMsg(es ? "Si la cuenta existe, recibirás un correo." : "If the account exists, you will receive an email.");
  }

  async function oauth(provider: "google" | "azure") {
    if (!configured) return;
    await client().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${location.origin}/dashboard`, ...(provider === "azure" ? { scopes: "email" } : {}) },
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {!configured && (
        <p role="status" className="rounded-lg border border-risk/50 bg-risk/10 p-3 text-sm text-risk">
          {d.auth_off}
        </p>
      )}
      <div>
        <label htmlFor="email" className="mb-1 block text-sm text-silver">{d.email}</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" disabled={!configured} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm text-silver">{d.password}</label>
        <div className="relative">
          <input
            id="password" name="password" required disabled={!configured}
            type={show ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="field pr-11"
          />
          <button
            type="button" onClick={() => setShow((s) => !s)}
            aria-label={show ? d.hide : d.show} aria-pressed={show}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-silver hover:text-warm"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
      {mode === "login" && (
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-silver">
            <input type="checkbox" name="remember" className="accent-[#D4AF37]" /> {d.remember}
          </label>
          <button type="button" onClick={(e) => recover(e.currentTarget.form!)} className="text-turquoise hover:underline">
            {d.forgot}
          </button>
        </div>
      )}
      <button type="submit" className="btn-gold w-full" disabled={!configured || busy}>
        {mode === "login" ? d.sign_in : d.create_account}
      </button>
      {mode === "login" && (
        <button type="button" onClick={enterDemo} disabled={!configured || busy} data-testid="demo-access"
          className="btn-ghost w-full border-turquoise/60 text-turquoise">
          {es ? "Acceder a la demo" : "Access the demo"}
        </button>
      )}
      {msg && <p role="status" className="text-sm text-gold-lum">{msg}</p>}

      <div className="flex items-center gap-3 text-xs text-silver/60"><span className="h-px flex-1 bg-silver/20" />OAuth<span className="h-px flex-1 bg-silver/20" /></div>
      <div className="grid gap-2">
        <button type="button" className="btn-ghost" disabled={!googleEnabled} onClick={() => oauth("google")}>
          {d.google}{!googleEnabled && <span className="ml-2 text-xs text-silver/60">({d.provider_off})</span>}
        </button>
        <button type="button" className="btn-ghost" disabled={!microsoftEnabled} onClick={() => oauth("azure")}>
          {d.microsoft}{!microsoftEnabled && <span className="ml-2 text-xs text-silver/60">({d.provider_off})</span>}
        </button>
      </div>
      <p className="text-center text-sm text-silver">
        {mode === "login" ? (
          <Link href="/register" className="text-gold-lum hover:underline">{d.create_account}</Link>
        ) : (
          <Link href="/login" className="text-gold-lum hover:underline">{d.login_title}</Link>
        )}
        {" · "}
        <Link href="/demo" className="text-turquoise hover:underline">Demo</Link>
      </p>
    </form>
  );
}
