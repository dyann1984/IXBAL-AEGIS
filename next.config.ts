import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// CSP: 'unsafe-inline' for styles is required by Next/Framer inline styles.
// Scripts: Next injects inline bootstrap scripts, so 'unsafe-inline' is kept until
// nonce-based CSP is added in MISSION 005 (tracked in TASKS.md).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co" + (isDev ? " ws:" : ""),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Lets a second dev server (e.g. the jury E2E) run beside another one without sharing .next.
  ...(process.env.AEGIS_DIST_DIR ? { distDir: process.env.AEGIS_DIST_DIR } : {}),
  poweredByHeader: false,
  // pdfjs-dist must load its worker from node_modules on the server; bundling it breaks ("Setting up fake worker failed").
  serverExternalPackages: ["pdfjs-dist"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
