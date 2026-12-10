import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const DOM_TESTS = [
  "tests/components/**/*.test.*",
  "tests/hook/**/*.test.*",
  "tests/files/**/*.test.*",
];

export default defineConfig({
  plugins: [react()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "logic",
          include: ["tests/**/*.test.ts"],
          exclude: DOM_TESTS,
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          include: DOM_TESTS,
          environment: "jsdom",
          setupFiles: ["tests/setup/dom.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text", "html", "lcov"],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
});
