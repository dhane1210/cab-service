import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const proxy = { "/api": {
    target: env.BACKEND_URL || "http://127.0.0.1:8080",
    rewrite: (path: string) => path.replace(/^\/api/, ""),
  } };
  return { plugins: [react()], server: { port: 5176, strictPort: true, proxy },
    preview: { port: 5176, strictPort: true, proxy } };
});
