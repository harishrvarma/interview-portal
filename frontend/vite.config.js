import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port: parseInt(env.VITE_PORT || "3398", 10),
      host: env.VITE_HOST || "192.168.0.1"
    },
    preview: {
      port: parseInt(env.VITE_PORT || "3398", 10),
      host: env.VITE_HOST || "192.168.0.1"
    }
  };
});
