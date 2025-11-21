import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), 
  ],
  server: {
    proxy: {
      "/orion": {
        target: "http://20.49.51.86:1026",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/orion/, ""),
      },
      "/sth": {
        target: "http://20.49.51.86:8666",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/sth/, ""),
      },
    },
  },
});
