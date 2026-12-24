import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { resolve } from "node:path";

const IMPORT = /(?:\bfrom|\bimport\s*\(?)\s*["'`]([^"'`]+)["'`]/g;

/** What a module's `text` imports: static, type, re-exported, side-effect and dynamic imports. */
export function importsIn(text: string): ReadonlyArray<string> {
  return Array.from(text.matchAll(IMPORT), (match) => match[1] ?? "");
}

function moduleFile(path: string): string {
  const file = [`${path}.ts`, `${path}.tsx`].find((candidate) => existsSync(candidate));
  if (file === undefined) throw new Error(`No module at ${path}.`);
  return file;
}

/** Everything imported by the module at `entry` and the modules it reaches by relative imports. */
export function reachableImports(entry: string): ReadonlyArray<string> {
  const seen = new Set<string>([entry]);
  const pending = [entry];
  const found: Array<string> = [];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    for (const source of importsIn(readFileSync(file, "utf8"))) {
      found.push(source);
      if (!source.startsWith(".")) continue;
      const target = moduleFile(resolve(dirname(file), source));
      if (seen.has(target)) continue;
      seen.add(target);
      pending.push(target);
    }
  }
  return found;
}
