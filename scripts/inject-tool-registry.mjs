import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { toolRegistry } from "./tool-registry.mjs";

const root = process.cwd();

export async function injectToolRegistry(targetFile = path.join(root, "index.html")) {
  let html = await readFile(targetFile, "utf8");
  const start = "<!-- TOOL-REGISTRY:START -->";
  const end = "<!-- TOOL-REGISTRY:END -->";
  const startIndex = html.indexOf(start);
  const endIndex = html.indexOf(end);

  if (startIndex < 0 || endIndex < 0 || endIndex < startIndex) {
    throw new Error("index.html is missing TOOL-REGISTRY markers");
  }

  const cards = toolRegistry
    .filter((tool) => tool.home !== false)
    .map((tool) => {
      const href = tool.path.replace(/\.html$/i, "");
      const keywords = escapeHtml(tool.keywords.join(" "));
      return [
        `<a class="tool-card" href="${href}" data-category="${tool.category}" data-keywords="${keywords}">`,
        `<span class="tool-icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24"><path d="${escapeHtml(tool.icon)}"/></svg></span>`,
        `<h2>${escapeHtml(tool.label)}</h2>`,
        `<p>${escapeHtml(tool.description)}</p>`,
        '<svg class="go" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
        "</a>"
      ].join("");
    })
    .join("\n");

  html = html.slice(0, startIndex + start.length) + "\n" + cards + "\n" + html.slice(endIndex);

  await writeFile(targetFile, html, "utf8");
  await normalizeJavaScriptModuleImports(path.join(root, "dist", "assets", "js"));
}

async function normalizeJavaScriptModuleImports(directory) {
  for (const file of await walk(directory)) {
    if (!/\.(?:js|mjs)$/i.test(file)) continue;

    const source = await readFile(file, "utf8");
    const normalized = source.replace(
      /(\bfrom\s*["']|\bimport\s*\(\s*["'])(\.\.?\/[^"']+)(["']\s*\)?)/g,
      (full, prefix, specifier, suffix) => {
        const target = path.resolve(path.dirname(file), specifier);
        const relative = path.relative(root, target).split(path.sep).join("/");

        if (!relative.startsWith("assets/js/") || !existsSync(target)) return full;
        return prefix + "/" + relative + suffix;
      }
    );

    if (normalized !== source) await writeFile(file, normalized, "utf8");
  }
}

async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(full));
    else if (entry.isFile()) result.push(full);
  }
  return result;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

if (import.meta.url === new URL("file://" + process.argv[1]).href) {
  await injectToolRegistry();
}
