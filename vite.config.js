import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [vue()],
    base: "/",
    server: {
      host: true,
      port: Number(env.PORT || 3000),
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
  };
});
