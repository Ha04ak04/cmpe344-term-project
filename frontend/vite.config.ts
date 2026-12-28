import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const { CHAT_BACKEND_URL } = loadEnv(mode, process.cwd(), "CHAT_");
  const proxy = {
    "^/api/chat(?:\\?|$)": {
      target: CHAT_BACKEND_URL || "http://127.0.0.1:3000",
      changeOrigin: true,
    },
    "/api/workspace/": CHAT_BACKEND_URL || "http://127.0.0.1:3000",
  };
  return {
    plugins: [react(), tailwind()],
    server: { proxy },
    preview: { proxy },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              /node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(
                id,
              )
            )
              return "react";
            if (
              /node_modules\/(recharts|victory-vendor|d3-[^/]+|decimal.js-light)\//.test(
                id,
              )
            )
              return "charts";
            if (/node_modules\/(zod|react-hook-form|@hookform)\//.test(id))
              return "forms";
          },
        },
      },
    },
    test: { environment: "jsdom" },
  };
});
