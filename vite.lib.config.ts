import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  publicDir: "src/style",
  build: {
    outDir: "lib",
    emptyOutDir: true,
    copyPublicDir: true,
    lib: {
      entry: {
        "dtaw-common": "src/index.ts",
        core: "src/core/index.ts",
        testing: "src/testing/index.ts",
      },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
    },
    rolldownOptions: {
      external: ["react", "react-dom", "react/jsx-runtime", "vitest", "@testing-library/react"],
    },
  },
});
