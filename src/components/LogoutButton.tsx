"use client";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export function LogoutButton({ label }: { label: string }) {
  const router = useRouter();
  return (
    <button type="button" className="btn-ghost flex w-full items-center gap-2 px-2 py-1 text-xs" data-testid="logout"
      onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login"); router.refresh(); }}>
      <LogOut size={14} aria-hidden /> {label}
    </button>
  );
}