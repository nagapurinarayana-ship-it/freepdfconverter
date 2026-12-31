import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { toolPaths } from "./tool-registry.mjs";

const scripts = path.join(process.cwd(), "assets", "js");
const networkPattern = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|\bnavigator\.sendBeacon\s*\(/i;
const forbiddenUploadPattern = /(?:method\s*:\s*["']POST["']|\.open\s*\(\s*["']POST["']|\.send\s*\(|multipart\/form-data|FormData\s*\()/i;
const failures = [];

for (const file of await readdir(scripts, { recursive: true })) {
  if (!/\.m?js$/.test(file) || ["ads.js", "monetization-config.js"].includes(file)) continue;
  const source = await readFile(path.join(scripts, file), "utf8");
  if (networkPattern.test(source) || forbiddenUploadPattern.test(source)) {
    failures.push(file + " -> direct network API or upload pattern in browser code");
  }
}

for (const relative of toolPaths) {
  const html = await readFile(relative, "utf8");
  if (/data-ad-zone|ad-choices|(?:ads|monetization-config)\.js/i.test(html)) {
    failures.push(relative + " -> advertising in a file-processing template");
  }
  for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
    if (!/^(?:\.\.\/|\/)assets\/(?:js|vendor)\//.test(src)) failures.push(relative + " -> unexpected script " + src);
  }
}
if (failures.length) throw new Error("Local-processing source checks failed:\n" + failures.join("\n"));
console.log(`Local-processing checks passed for the browser scripts and ${toolPaths.length} tool templates.`);
