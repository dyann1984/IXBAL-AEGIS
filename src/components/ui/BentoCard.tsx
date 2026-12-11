import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function BentoCard({
  title,
  subtitle,
  href,
  actionLabel,
  icon,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  actionLabel?: string;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`bento-card flex flex-col p-5 ${className}`}>
      <header className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {icon && (
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/25 bg-obsidian/70 text-gold-lum">
              {icon}
            </span>
          )}
          <div>
            <h2 className="font-display text-base tracking-wide text-gold-lum">{title}</h2>
            {subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}
          </div>
        </div>
        {href && (
          <Link
            href={href}
            className="inline-flex items-center gap-1 rounded-lg border border-gold/20 px-2.5 py-1 text-[11px] text-silver transition hover:border-jade/50 hover:text-jade"
          >
            {actionLabel}
            <ArrowUpRight size={12} aria-hidden />
          </Link>
        )}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}
