import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Bản build ghi vào ../web, là thư mục FastAPI phục vụ. Người chạy app không cần Node.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "../web", emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});
