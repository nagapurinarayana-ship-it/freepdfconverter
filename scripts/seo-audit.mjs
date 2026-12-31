import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { canonicalAliases, canonicalPagePathname, indexablePages, supplementalPages, pagePathname } from "./site-config.mjs";
import { allLocalizedPaths } from "./localized-content.mjs";

const dist = path.join(process.cwd(), "dist");
const SITE = String(process.env.SITE_ORIGIN || "https://freepdfconverter-all-in-one.pages.dev").replace(/\/+$/, "");
let failed = false;
const titles = new Map();

function fail(message) {
  failed = true;
  console.error("FAIL " + message);
}

function localPath(relative) {
  return path.join(dist, relative);
}

function schemaTypes(html, file) {
  const types = [];
  for (const match of html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1]);
      for (const node of parsed["@graph"] || [parsed]) {
        if (node["@type"]) types.push(node["@type"]);
        if (node.breadcrumb?.["@type"] === "BreadcrumbList") types.push("BreadcrumbList");
      }
    } catch (error) {
      fail(file + ": invalid JSON-LD (" + error.message + ")");
    }
  }
  return types;
}

function checkStructuredDataUrls(html, file) {
  const origin = new URL(SITE).origin
  const urlKeys = new Set(['url', '@id', 'item', 'mainEntityOfPage', 'sameAs'])
  function visit(value, key = '') {
    if (typeof value === 'string' && urlKeys.has(key)) {
      try {
        const parsed = new URL(value)
        if (parsed.origin === origin && /\.html$/i.test(parsed.pathname)) {
          fail(file + ': structured data still references a legacy .html URL: ' + value)
        }
      } catch {}
      return
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item, key)
      return
    }
    if (value && typeof value === 'object') {
      for (const [childKey, childValue] of Object.entries(value)) visit(childValue, childKey)
    }
  }
  for (const match of html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { visit(JSON.parse(match[1])) } catch {}
  }
}

async function checkPage(relative, expectedUrl, localized = false) {
  const file = localPath(relative);
  if (!await requireFile(file)) return;
  const html = await readFileSync(file);
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "";
  const description = html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=(["'])(.*?)\1[^>]*>/i)?.[2]?.trim() || "";
  const canonical = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)?.[1] || "";
  const robots = html.match(/<meta\s+[^>]*name=["']robots["'][^>]*content=["']([^"']+)["'][^>]*>/i)?.[1] || "";
  const canonicalCount = (html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*>/gi) || []).length;
  const robotsCount = (html.match(/<meta\s+[^>]*name=["']robots["'][^>]*>/gi) || []).length;
  if (canonicalCount !== 1) fail(relative + ": expected exactly one canonical tag, found " + canonicalCount);
  if (robotsCount !== 1) fail(relative + ": expected exactly one robots meta tag, found " + robotsCount);
  const h1Count = (html.match(/<h1\b/gi) || []).length;

  if (!title) fail(relative + ": missing title");
  if (!description) fail(relative + ": missing meta description");
  if (canonical !== expectedUrl) fail(relative + ": canonical mismatch; expected " + expectedUrl + ", got " + (canonical || "(missing)"));
  if (h1Count !== 1) fail(relative + ": expected exactly one H1");
  if (!/index/i.test(robots) || !/follow/i.test(robots)) fail(relative + ": expected index,follow robots directive");
  if (!/max-image-preview:large/i.test(robots)) fail(relative + ": missing max-image-preview:large");
  if (/<meta\s+name=["']keywords["']/i.test(html)) fail(relative + ": obsolete meta keywords found");
  if (/<meta\s+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) fail(relative + ": indexable page is noindex");

  if (title.length < 25 || title.length > 70) console.warn("WARN " + relative + ": title length " + title.length);
  if (description.length < 70 || description.length > 180) console.warn("WARN " + relative + ": description length " + description.length);

  for (const marker of [
    /property=["']og:title["']/i,
    /property=["']og:description["']/i,
    /property=["']og:url["']/i,
    /property=["']og:image["']/i,
    /name=["']twitter:card["']/i,
    /name=["']twitter:image["']/i
  ]) {
    if (!marker.test(html)) fail(relative + ": incomplete social metadata");
  }

  const types = schemaTypes(html, relative);
  checkStructuredDataUrls(html, relative);
  if (types.filter(type => type === "WebPage" || type === "CollectionPage").length !== 1) {
    fail(relative + ": expected exactly one page record in structured data");
  }
  if (relative !== "index.html" && types.filter(type => type === "BreadcrumbList").length !== 1) {
    fail(relative + ": expected exactly one breadcrumb list");
  }
  if (relative.startsWith("tools/") && !types.includes("SoftwareApplication") && !types.includes("WebApplication")) {
    fail(relative + ": tool page missing SoftwareApplication structured data");
  }
  if (relative.startsWith("guides/") && relative !== "guides/index.html" && types.filter(type => type === "Article").length !== 1) {
    fail(relative + ": expected exactly one Article record for the guide");
  }
  if (types.includes("FAQPage")) fail(relative + ": deprecated FAQPage structured data should not be emitted");
  if (/href=["'](?!https?:|mailto:|tel:|#|\/)[^"']*\.html(?:[?#][^"']*)?["']/i.test(html)) {
    fail(relative + ": local internal link still points to a .html duplicate");
  }

  if (localized) {
    for (const lang of ["en", "de", "fr", "es", "x-default"]) {
      if (!html.includes('hreflang="' + lang + '"')) fail(relative + ": missing hreflang " + lang);
    }
  }

  const prior = titles.get(title);
  if (prior && prior !== relative) fail(relative + ": duplicate title also used by " + prior);
  else if (title) titles.set(title, relative);

  console.log("PASS " + relative);
}

async function requireFile(file) {
  try {
    await access(file);
    return true;
  } catch {
    fail("missing file " + path.relative(dist, file));
    return false;
  }
}

async function readFileSync(file) {
  return readFile(file, "utf8");
}

for (const relative of [...indexablePages, ...supplementalPages]) {
  await checkPage(relative, SITE + canonicalPagePathname(relative));
}

for (const item of allLocalizedPaths()) {
  const relative = item.path.replace(/^\//, "") + (item.path.endsWith("/") ? "index.html" : ".html");
  await checkPage(relative, SITE + item.path, true);
}

const sitemapPath = path.join(dist, "sitemap.xml");
const robotsPath = path.join(dist, "robots.txt");
const sitemap = await readFileSync(sitemapPath);
const sitemapUrls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

if (!sitemapUrls.size) fail("dist/sitemap.xml has no URLs");
if (new Set([...sitemapUrls]).size !== sitemapUrls.size) fail("sitemap contains duplicate URLs");
for (const relative of indexablePages.filter((item) => !canonicalAliases[item])) {
  const url = SITE + pagePathname(relative);
  if (!sitemapUrls.has(url)) fail("sitemap missing canonical page " + url);
}
for (const [alias, target] of Object.entries(canonicalAliases)) {
  const aliasUrl = SITE + pagePathname(alias);
  const targetUrl = SITE + pagePathname(target);
  if (!indexablePages.includes(target)) fail(alias + ": canonical target is not in indexablePages: " + target);
  if (sitemapUrls.has(aliasUrl)) fail("sitemap must not include canonical alias " + aliasUrl);
  if (!sitemapUrls.has(targetUrl)) fail("sitemap missing canonical target " + targetUrl);
}
for (const relative of supplementalPages) {
  const url = SITE + pagePathname(relative);
  if (!sitemapUrls.has(url)) fail("sitemap missing supplemental public page " + url);
}
for (const item of allLocalizedPaths()) {
  const url = SITE + item.path;
  if (!sitemapUrls.has(url)) fail("sitemap missing localized URL " + url);
}
for (const url of sitemapUrls) {
  if (!url.startsWith(SITE + "/")) fail("sitemap contains foreign-origin URL " + url);
  if (/\.html(?:$|[?#])/.test(url)) fail("sitemap contains legacy .html URL " + url);
}

const robots = await readFileSync(robotsPath);
if (!/User-agent:\s*\*/i.test(robots)) fail("robots.txt missing User-agent *");
if (!/Allow:\s*\//i.test(robots)) fail("robots.txt missing Allow: /");
if (!robots.includes("Sitemap: " + SITE + "/sitemap.xml")) fail("robots.txt does not point to production sitemap");

for (const relative of ["404.html", "offline.html"]) {
  const file = localPath(relative);
  try {
    const html = await readFileSync(file);
    if (!/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) fail(relative + " must be noindex");
  } catch {}
}

if (failed) process.exit(1);
console.log("FreePDF SEO audit passed for " + sitemapUrls.size + " sitemap URLs.");
