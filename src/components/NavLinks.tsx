"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, FilePlus2, FolderOpen, Bot, PenSquare, CalendarClock, ShieldCheck, Settings,
} from "lucide-react";
import { dictionaries, type Lang, type Key } from "@/lib/i18n";

const NAV: { href: string; key: Key; Icon: typeof Home }[] = [
  { href: "/dashboard", key: "nav_home", Icon: Home },
  { href: "/review/new", key: "nav_new", Icon: FilePlus2 },
  { href: "/documents", key: "nav_docs", Icon: FolderOpen },
  { href: "/agents", key: "nav_agents", Icon: Bot },
  { href: "/studio", key: "nav_studio", Icon: PenSquare },
  { href: "/chronos", key: "nav_chronos", Icon: CalendarClock },
  { href: "/security", key: "nav_security", Icon: ShieldCheck },
  { href: "/settings", key: "nav_settings", Icon: Settings },
];

export function NavLinks({ lang, compact }: { lang: Lang; compact?: boolean }) {
  const path = usePathname();
  return (
    <>
      {NAV.map(({ href, key, Icon }) => {
        const active = path === href || (href !== "/dashboard" && path.startsWith(href.split("/new")[0] + "/"));
        const label = dictionaries[lang][key];
        return (
          <Link
            key={href}
            href={href}
            aria-label={compact ? label : undefined}
            aria-current={active ? "page" : undefined}
            className={
              compact
                ? `rounded-lg p-2 transition ${
                    active ? "bg-gold/15 text-gold-lum" : "text-silver hover:text-ivory"
                  }`
                : `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${
                    active
                      ? "border-gold/40 bg-gradient-to-r from-gold/15 to-transparent text-gold-lum shadow-[inset_2px_0_0_#C6A15B]"
                      : "border-transparent text-silver hover:border-gold/15 hover:bg-white/[0.03] hover:text-ivory"
                  }`
            }
          >
            <Icon size={17} className={active ? "text-gold-lum" : "text-silver/80"} aria-hidden />
            {compact ? null : label}
          </Link>
        );
      })}
    </>
  );
}
