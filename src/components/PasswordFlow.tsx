"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase-browser";

type Props = { mode: "confirm" | "reset"; url?: string; anonKey?: string };

type Status = "working" | "need-password" | "done" | "error";

/**
 * Post-email-link flow for IXBAL AEGIS:
 *  - mode="confirm": validates the email-confirmation link and reports the result.
 *  - mode="reset":   validates the recovery link, then lets the user set a new password.
 * Everything runs through the public anon client; Supabase RLS stays authoritative.
 */
export function PasswordFlow({ mode, url, anonKey }: Props) {
  const configured = Boolean(url && anonKey);
  const [status, setStatus] = useState<Status>(configured ? "working" : "error");
  const [detail, setDetail] = useState<string | null>(configured ? null : "Supabase no está configurado en este despliegue.");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;

    async function run() {
      const sb = getBrowserClient(url!, anonKey!);
      const q = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const get = (k: string) => q.get(k) ?? hash.get(k);
      try {
        const code = get("code");
        const tokenHash = get("token_hash");
        const type = get("type") ?? (tokenHash ? "signup" : null);
        const access = get("access_token");
        const refresh = get("refresh_token");

        if (code) {
          const { error } = await sb.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash && type) {
          const { error } = await sb.auth.verifyOtp({ type: type as never, token_hash: tokenHash });
          if (error) throw error;
        } else if (access && refresh) {
          const { error } = await sb.auth.setSession({ access_token: access, refresh_token: refresh });
          if (error) throw error;
        } else {
          if (!cancelled) {
            setStatus("error");
            setDetail("Este enlace no es válido o ya expiró. Solicítalo de nuevo.");
          }
          return;
        }

        if (cancelled) return;
        if (mode === "confirm") {
          setStatus("done");
          setDetail("Cuenta confirmada. Ya puedes iniciar sesión.");
        } else {
          setStatus("need-password");
          setDetail(null);
        }
      } catch (e) {
        if (cancelled) return;
        setStatus("error");
        setDetail(e instanceof Error ? e.message : "No se pudo validar el enlace.");
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [configured, mode, url, anonKey]);

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password.length < 8) {
      setDetail("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setBusy(true);
    setDetail(null);
    try {
      const sb = getBrowserClient(url!, anonKey!);
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
      setStatus("done");
      setDetail("Contraseña actualizada. Ya puedes iniciar sesión.");
    } catch (err) {
      setDetail(err instanceof Error ? err.message : "No se pudo actualizar la contraseña.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "working") {
    return (
      <p className="flex items-center justify-center gap-2 text-sm text-silver" role="status">
        <Loader2 size={16} className="animate-spin text-jade" aria-hidden />
        Validando enlace seguro…
      </p>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-4 text-center" role="status">
        <p className="text-sm text-risk">{detail}</p>
        <Link href="/login" className="btn-ghost inline-flex items-center gap-2 text-sm">
          <ShieldCheck size={15} aria-hidden />
          Volver al inicio de sesión
        </Link>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="space-y-4 text-center" role="status">
        <CheckCircle2 className="mx-auto text-jade" size={34} aria-hidden />
        <p className="text-sm text-ivory">{detail}</p>
        <Link href="/login" className="btn-gold inline-flex items-center gap-2 text-sm">
          Iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={savePassword} className="space-y-4">
      <p className="flex items-center gap-2 text-xs text-silver">
        <KeyRound size={14} className="text-gold-lum" aria-hidden />
        Enlace validado. Elige tu nueva contraseña.
      </p>
      <div>
        <label htmlFor="new-password" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-silver">
          Nueva contraseña
        </label>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
          placeholder="Mínimo 8 caracteres"
        />
      </div>
      {detail ? (
        <p role="status" className="rounded-lg border border-risk/40 bg-risk/10 px-3 py-2 text-xs text-risk">
          {detail}
        </p>
      ) : null}
      <button type="submit" className="btn-gold flex w-full items-center justify-center gap-2" disabled={busy}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
        Guardar contraseña
      </button>
    </form>
  );
}
