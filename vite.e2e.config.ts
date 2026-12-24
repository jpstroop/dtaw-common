import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const ROOT = import.meta.dirname;
const DIST = resolve(ROOT, "dist");
const RELEASE = resolve(DIST, "release");
const PAGE_ROOT = "tests/e2e/page";
const PAGES = ["index.html", "dialogs.html", "segmented.html"];
const MAX_SOURCE_BYTES = 64 * 1024 * 1024;

/**
 * Copies the source of the latest release tag at or before the working tree's commit under `dist`,
 * and returns the path of the copy. It throws when the clone has no release tags.
 */
function previousSource(): string {
  const tag = execFileSync("git", ["describe", "--tags", "--abbrev=0", "--match", "v*"], {
    cwd: ROOT,
    encoding: "utf8",
  }).trim();
  const archive = execFileSync("git", ["archive", "--format=tar", tag, "src"], {
    cwd: ROOT,
    maxBuffer: MAX_SOURCE_BYTES,
  });
  rmSync(RELEASE, { recursive: true, force: true });
  mkdirSync(RELEASE, { recursive: true });
  execFileSync("tar", ["-xf", "-", "-C", RELEASE], { input: archive });
  return resolve(RELEASE, "src");
}

export default defineConfig(({ mode, isPreview }) => {
  if (isPreview === true) return { appType: "mpa", build: { outDir: DIST } };
  const source = mode === "previous" ? previousSource() : resolve(ROOT, "src");
  return {
    root: PAGE_ROOT,
    base: "./",
    plugins: [react()],
    resolve: {
      alias: [
        { find: /^dtaw-common$/, replacement: `${source}/index.ts` },
        { find: /^dtaw-common\/(.+\.css)$/, replacement: `${source}/style/$1` },
      ],
    },
    build: {
      outDir: resolve(DIST, mode),
      emptyOutDir: true,
      rolldownOptions: {
        input: PAGES.map((page) => resolve(ROOT, PAGE_ROOT, page)),
      },
    },
  };
});
