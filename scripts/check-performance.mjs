import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const dist = path.join(process.cwd(), "dist");
const failures = [];
const files = (await readdir(dist, { recursive: true })).map((file) => file.replaceAll(path.sep, "/"));
const pages = files.filter((file) => file.endsWith(".html"));
const provider = /effectivecpmnetwork|highperformanceformat|highrevenueformat|profitableratecpmnetwork|googlesyndication|adsbygoogle/i;
let placements = 0;
for (const relative of pages) {
  const html = await readFile(path.join(dist, relative), "utf8");
  const eligible = relative === "index.html" || /^(guides|topics)\//.test(relative);
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="[^"]*\/(monetization-config|ads)(?:\.[^"]*)?\.js"[^>]*>/gi)];
  const slots = html.match(/class="display-slot"/g) || [];
  const preferences = html.match(/id="ad-choices"/g) || [];
  if (/data-ad-zone|freepdf-effectivecpm|ad-container/i.test(html) || provider.test(html)) {
    failures.push(relative + " -> legacy ad placement or third-party advertising request in HTML");
  }
  if (!eligible) {
    if (scripts.length || slots.length || preferences.length) failures.push(relative + " -> advertising on an excluded page");
    continue;
  }
  if (scripts.map((match) => match[1]).join(",") !== "monetization-config,ads" ||
      scripts.some(([tag]) => !/\.[a-f0-9]{10}\.js" defer/.test(tag))) {
    failures.push(relative + " -> display scripts must be fingerprinted, deferred and ordered");
  }
  if (slots.length !== 1 || preferences.length !== 1 || html.indexOf("</main>") < 0 ||
      html.indexOf('id="ad-choices"') < html.indexOf("</main>") || /type="file"/.test(html) ||
      !html.includes('data-choice="allow"') || !html.includes('data-choice="deny"')) {
    failures.push(relative + " -> expected one optional display placement after the content with both consent choices");
  }
  placements++;
}

for (const file of files.filter((name) => /^assets\/js\/.*\.m?js$/.test(name))) {
  const source = await readFile(path.join(dist, file), "utf8");
  if (/adsbygoogle|googlesyndication|popunder|smartlink|socialBarSrc|adsenseAutoAds/i.test(source)) {
    failures.push(file + " -> unsupported ad format or automatic fallback");
  }
  if (/^assets\/js\/ads\./.test(file)) {
    if (!source.includes("highrevenueformat.com/") || !source.includes("profitableratecpmnetwork.com/") ||
        !source.includes("frame.sandbox") || source.includes("allow-same-origin")) {
      failures.push(file + " -> expected isolated display units");
    }
  } else if (provider.test(source)) {
    failures.push(file + " -> advertising outside the opt-in loader");
  }
}
const home = await readFile(path.join(dist, "index.html"), "utf8");
const seller = (await readFile(path.join(dist, "ads.txt"), "utf8")).match(/^google\.com,\s*(pub-\d+),\s*DIRECT,/m)?.[1];
if (!seller || !home.includes(`name="google-adsense-account" content="ca-${seller}"`)) {
  failures.push("Google verification and the ads.txt seller declaration must match");
}
if (failures.length) throw new Error("Monetization checks failed:\n" + failures.join("\n"));
console.log(`Display advertising checks passed: ${placements} eligible, ${pages.length - placements} excluded pages.`);
