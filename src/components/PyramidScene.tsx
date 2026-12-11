/**
 * Self-hosted cinematic Mesoamerican pyramid backdrop & carved obsidian stone reliefs.
 * Zero external URLs: assets live in /public/images/.
 */
export function PyramidScene({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/pyramid-royal.jpg"
        alt=""
        className="h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/35 to-obsidian/65" />
      <div className="absolute inset-0 bg-gradient-to-r from-obsidian/45 via-transparent to-obsidian/80" />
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
