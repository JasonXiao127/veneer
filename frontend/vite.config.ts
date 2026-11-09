import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Keep the browser's Host header so the backend's login origin check
      // sees the same hostname the browser used (localhost or a LAN IP).
      "/api": { target: `http://localhost:${process.env.PORT ?? 8081}`, changeOrigin: false },
    },
  },
  build: { outDir: "dist", sourcemap: false },
});
