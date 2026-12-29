import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      manifest: {
        name: "Speculator Content Studio",
        short_name: "Speculator",
        theme_color: "#111419",
        icons: [{ src: "mark.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: { globPatterns: ["**/*.{html,css,js,svg,woff2}"] },
    }),
  ],
});
