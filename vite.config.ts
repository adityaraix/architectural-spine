import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// Baseline response headers for pages and assets. No Content-Security-Policy yet: the theme
// script is inline and would need a nonce or hash first.
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export default defineConfig(({ command }) => ({
  resolve: {
    tsconfigPaths: true,
    dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-start"],
  },
  plugins: [
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
    tailwindcss(),
    // Nitro only for production builds. Target is Vercel when building there, otherwise Cloudflare; override with NITRO_PRESET.
    ...(command === "build"
      ? [
          nitro({
            preset:
              process.env["NITRO_PRESET"] ??
              (process.env["VERCEL"] ? "vercel" : "cloudflare-module"),
            routeRules: { "/**": { headers: securityHeaders } },
          }),
        ]
      : []),
  ],
}));
