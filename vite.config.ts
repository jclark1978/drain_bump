import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Self-contained, relocatable build: base "./" so the dist/ folder can be
// served from any path (file host, subfolder, GitHub Pages, etc.) without
// rewriting asset URLs.
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/icon.svg"],
      manifest: {
        id: "/",
        name: "MindBrain",
        short_name: "MindBrain",
        description:
          "An infinite mind-mapping canvas for parent, child, and jump-linked thoughts.",
        theme_color: "#0f1220",
        background_color: "#0f1220",
        display: "standalone",
        start_url: "./",
        scope: "./",
        icons: [
          {
            src: "icons/icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
      },
    }),
  ],
});
