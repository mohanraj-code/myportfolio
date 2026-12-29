import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  build: { target: "es2020" },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
