import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const dist = path.join(process.cwd(), "dist");
const singletonMetaKeys = new Set([
  "name:viewport",
  "name:description",
  "name:robots",
  "name:theme-color",
  "name:twitter:card",
  "name:twitter:title",
  "name:twitter:description",
  "name:twitter:image",
  "name:twitter:image:alt",
  "property:og:type",
  "property:og:site_name",
  "property:og:title",
  "property:og:description",
  "property:og:url",
  "property:og:image",
  "property:og:image:alt",
  "property:og:image:width",
  "property:og:image:height"
]);

const htmlFiles = [];
await collectHtml(dist);

for (const file of htmlFiles) {
  let html = await readFile(file, "utf8");
  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  // Search Console verification HTML is a standalone token file, not a page template.
  if (!headMatch) continue;

  const head = headMatch[1];
  const latestTagByKey = new Map();
  for (const match of head.matchAll(/<meta\b[^>]*>/gi)) {
    const key = metaKey(match[0]);
    if (key && singletonMetaKeys.has(key)) latestTagByKey.set(key, match[0]);
  }

  // Share the final page copy, not older template text or twice-escaped entities.
  const title = head.match(/<title>([^<]+)<\/title>/i)?.[1]?.replaceAll('"', "&quot;");
  const description = latestTagByKey.get("name:description")?.match(/content="([^"]*)"/i)?.[1];
  for (const [field, value] of [["title", title], ["description", description]]) {
    if (!value) continue;
    latestTagByKey.set("property:og:" + field, `<meta property="og:${field}" content="${value}">`);
    latestTagByKey.set("name:twitter:" + field, `<meta name="twitter:${field}" content="${value}">`);
  }

  const seen = new Set();
  const normalizedHead = head.replace(/<meta\b[^>]*>/gi, (tag) => {
    const key = metaKey(tag);
    if (!key || !singletonMetaKeys.has(key)) return tag;
    if (seen.has(key)) return "";
    seen.add(key);
    return latestTagByKey.get(key) || tag;
  });

  for (const key of singletonMetaKeys) {
    const count = [...normalizedHead.matchAll(/<meta\b[^>]*>/gi)]
      .filter((match) => metaKey(match[0]) === key).length;
    if (count > 1) {
      throw new Error(path.relative(dist, file) + ": duplicate singleton metadata " + key);
    }
  }

  if (normalizedHead !== head) {
    html = html.slice(0, headMatch.index) +
      headMatch[0].replace(head, normalizedHead) +
      html.slice(headMatch.index + headMatch[0].length);
    await writeFile(file, html, "utf8");
  }
}

console.log("Normalized singleton viewport, Open Graph and Twitter metadata on " + htmlFiles.length + " generated HTML pages.");

async function collectHtml(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) await collectHtml(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) htmlFiles.push(full);
  }
}

function metaKey(tag) {
  const property = tag.match(/\bproperty\s*=\s*(["'])(.*?)\1/i)?.[2];
  const name = tag.match(/\bname\s*=\s*(["'])(.*?)\1/i)?.[2];
  if (property) return "property:" + property.toLowerCase();
  if (name) return "name:" + name.toLowerCase();
  return "";
}
