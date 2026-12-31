import { access, readFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const failures = [];

for (const file of await walk(path.join(dist, "assets", "js"))) {
  if (!/\.(?:js|mjs)$/i.test(file)) continue;

  const source = await readFile(file, "utf8");
  const syntax = spawnSync(process.execPath, ["--check", "--input-type=module"], { input: source, encoding: "utf8" });
  if (syntax.error) throw syntax.error;
  if (syntax.status !== 0) failures.push(path.relative(dist, file) + " -> " + syntax.stderr.trim());
  const specifiers = [];

  for (const match of source.matchAll(/\bfrom\s*["']([^"']+)["']/g)) specifiers.push(match[1]);
  for (const match of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) specifiers.push(match[1]);

  for (const specifier of specifiers) {
    if (!(specifier.startsWith(".") || specifier.startsWith("/assets/js/"))) continue;

    // Query/hash suffixes are valid browser cache-busters, not filesystem
    // path segments. Strip them only for existence checks, not from imports.
    const localPath = specifier.split(/[?#]/, 1)[0];
    const target = localPath.startsWith("/")
      ? path.join(dist, localPath.slice(1))
      : path.resolve(path.dirname(file), localPath);

    try {
      await access(target);
    } catch {
      failures.push(path.relative(dist, file) + " -> missing module " + specifier);
    }
  }
}

if (failures.length) {
  console.error("Module import validation failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}

console.log("Browser script syntax and module import validation passed.");

async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(full));
    else if (entry.isFile()) result.push(full);
  }
  return result;
}
