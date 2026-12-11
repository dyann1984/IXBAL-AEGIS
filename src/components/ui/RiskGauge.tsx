import { useId } from "react";

/** Radial arc gauge for the indicative risk index (0–100). */
export function RiskGauge({
  value,
  label,
  size = "md",
}: {
  value: number | null;
  label: string;
  size?: "sm" | "md";
}) {
  const uid = useId().replace(/:/g, "");
  const clamped = value === null ? 0 : Math.max(0, Math.min(100, value));
  const r = 38;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  const strokeColor =
    value === null
      ? "#7C8594"
      : clamped >= 65
        ? "#E85D65"
        : clamped >= 35
          ? "#C6A15B"
          : "#35C6A0";

  const dim = size === "sm" ? "h-20 w-20" : "h-24 w-24";
  const textClass = size === "sm" ? "text-2xl" : "text-3xl";

  return (
    <div
      className={`relative grid ${dim} shrink-0 place-items-center`}
      role="img"
      aria-label={value === null ? label : `${label}: ${clamped}/100`}
    >
      <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={`rg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={strokeColor} />
            <stop offset="100%" stopColor={value === null ? "#7C8594" : "#E5C98B"} />
          </linearGradient>
        </defs>
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="rgba(198, 161, 91, 0.14)"
          strokeWidth="6.5"
        />
        {value !== null && (
          <circle
            cx="48"
            cy="48"
            r={r}
            fill="none"
            stroke={`url(#rg-${uid})`}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-display ${textClass} leading-none gold-text`}>
          {value === null ? "—" : clamped}
        </span>
        <span className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-silver">
          /100
        </span>
      </div>
    </div>
  );
}
