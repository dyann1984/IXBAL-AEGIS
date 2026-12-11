/**
 * Self-hosted cinematic Mesoamerican pyramid backdrop & carved obsidian stone reliefs.
 * Zero external URLs: assets live in /public/images/.
 */
export function PyramidScene({ className = "" }: { className?: string }) {
  return (
    // Positioning is supplied by the caller (absolute inset-0) so the scene can never
    // fall back to normal flow and push the auth content out of the first screen.
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/pyramid-royal.jpg"
        alt=""
        className="h-full w-full object-cover object-center"
      />
      {/* Cinematic grade: dark floor for contrast, lighter crown so the pyramid reads. */}
      <div className="absolute inset-0 bg-gradient-to-t from-obsidian/95 via-obsidian/25 to-obsidian/45" />
      <div className="absolute inset-0 bg-gradient-to-r from-obsidian/40 via-transparent to-obsidian/75" />
      {/* Warm key light on the pyramid without touching text contrast. */}
      <div className="absolute inset-0 bg-[radial-gradient(65%_48%_at_52%_28%,rgba(230,196,124,0.16),transparent_72%)]" />
    </div>
  );
}

/** Subtle carved obsidian stone surface for internal AppShell screens. */
export function ObsidianBackdrop({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/obsidian-stone.jpg"
        alt=""
        className="h-full w-full object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-obsidian/80 to-obsidian/95" />
    </div>
  );
}

/** Pre-Hispanic stepped-fret (greca) corner ornament in antique gold. */
export function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none" stroke="#C6A15B" strokeOpacity=".42">
      <path d="M2 118 V2 H118" strokeWidth="1.6" />
      <path d="M12 108 V12 H108 V28 H28 V108 Z" strokeWidth="1.2" />
      <path d="M22 98 V22 H98 V38 H38 V98 Z" strokeWidth="1" />
      <rect x="44" y="44" width="10" height="10" strokeWidth=".9" />
    </svg>
  );
}
