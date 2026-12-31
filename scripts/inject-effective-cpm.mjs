import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { indexablePages } from "./site-config.mjs";

const dist = path.join(process.cwd(), "dist");
const assets = await readdir(path.join(dist, "assets", "js"));
const scripts = ["monetization-config", "ads"].map((name) => {
  const matches = assets.filter((file) => new RegExp(`^${name}\\.[a-f0-9]{10}\\.js$`).test(file));
  if (matches.length !== 1) throw new Error(`Expected one fingerprinted ${name} script`);
  return `<script src="/assets/js/${matches[0]}" defer></script>`;
}).join("\n");

const preferences = `<aside class="container ad-preferences" id="ad-choices" aria-label="Ad preferences" hidden>
  <details>
    <summary>Ad preferences <span data-ad-state></span></summary>
    <p>Optional display ads help fund FreePDF Tools. If you allow them, Adsterra and its partners may use cookies, your IP address and device information to show and measure ads on browsing pages. File tools stay ad-free. <a href="/privacy#advertising">Privacy details</a></p>
    <div class="ad-actions">
      <button class="button secondary" type="button" data-choice="deny">No thanks</button>
      <button class="button secondary" type="button" data-choice="allow">Allow display ads</button>
    </div>
  </details>
  <span role="status"></span>
  <div class="display-slot" hidden><span>Advertisement</span></div>
</aside>`;

const browsingPages = indexablePages.filter((name) => name === "index.html" || /^(guides|topics)\//.test(name));
for (const relative of browsingPages) {
  const file = path.join(dist, relative);
  const html = await readFile(file, "utf8");
  if (!html.includes("</main>") || /<input\b[^>]*type=["']file["']/i.test(html)) {
    throw new Error(`Not a reading page: ${relative}`);
  }
  if (html.includes('id="ad-choices"')) continue;
  await writeFile(file, html.replace("</head>", scripts + "\n</head>").replace("</main>", "</main>\n" + preferences));
}
console.log(`Prepared optional display advertising on ${browsingPages.length} browsing pages.`);
