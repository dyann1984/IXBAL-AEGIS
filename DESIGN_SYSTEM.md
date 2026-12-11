# Design System — Obsidian Premium Experience (MISSION UI 001)

## Palette
- **Obsidiana (`--obsidian`)**: `#080B10` — primary background & deep canvas
- **Negro profundo (`--deep-black`)**: `#10141C` — elevated surfaces, sidebar, Bento cards
- **Oro antiguo (`--gold`)**: `#C6A15B` (highlight `--gold-lum: #E5C98B`, dim `--gold-dim: #8C6F38`) — primary CTAs, display headings, hairline borders
- **Jade (`--jade`)**: `#35C6A0` — active verification, focus rings, live telemetry
- **Marfil (`--ivory`)**: `#F5F1E8` — high-contrast primary typography
- **Semantic**: `--risk: #E85D65`, `--valid: #35C6A0`, `--silver: #B8B2A6`, `--muted: #7C8594`

## Typography
Self-hosted via `next/font/local` (`src/app/fonts/`):
- **Display**: `Cinzel` (`--font-cinzel`)
- **UI / Body**: `Geist` (`--font-geist-sans`)
- **Monospace (hashes, ISO dates, scores)**: `Geist Mono` (`--font-geist-mono`)

## Surface & Component Primitives
- `.stone-texture`: discreet SVG fractal-noise stone grain (`opacity: 0.032`)
- `.panel` & `.bento-card`: controlled obsidian glassmorphism (`backdrop-filter: blur(12-14px)`), `1px` antique gold border, subtle ivory top rim highlight
- `.btn-gold` / `.btn-ghost` / `.field`: accessible focus-visible rings (`2px solid var(--jade)`)
- `src/components/Logo.tsx`: IXBAL AEGIS wordmark with integrated Balance of Justice (`Scale` as the "A" of AEGIS and standalone isotype)
- `src/components/PyramidScene.tsx`: original cinematic Mesoamerican stepped pyramid backdrop & `CornerOrnament`
- `src/components/ui/BentoCard.tsx`, `RiskGauge.tsx`, `AgentCard.tsx`, `MotionPrimitives.tsx`
