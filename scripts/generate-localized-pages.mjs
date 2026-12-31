import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ENGLISH_PATHS, LOCALES, PAGE_KEYS, allLocalizedPaths, englishPath, getLocalizedPage, localePagePath } from "./localized-content.mjs";
import { SEARCH_INTENT_PAGES } from "./generate-search-intent-pages.mjs";

const dist = path.join(process.cwd(), "dist");
const origin = (process.env.SITE_ORIGIN || "https://freepdfconverter-all-in-one.pages.dev").replace(/\/$/, "");
const cssFiles = await readdir(path.join(dist, "assets", "css"));
const stylesheet = cssFiles.find((name) => /^styles\.[a-f0-9]{10}\.css$/.test(name));
if (!stylesheet) throw new Error("Fingerprinting stylesheet not found before localized page generation.");
const common = (await readdir(path.join(dist, "assets", "js"))).find((name) => /^common\.[a-f0-9]{10}\.js$/.test(name));
if (!common) throw new Error("Missing fingerprinted shared navigation script");

const labels = {
  de: {
    skip: "Zum Inhalt", guides: "PDF-Anleitungen (Englisch)", extract: "PDF-Text extrahieren",
    trust: ["Verarbeitung im Browser", "Kein Konto erforderlich", "Dateien bleiben auf Ihrem Gerät"]
  },
  fr: {
    skip: "Aller au contenu", guides: "Guides PDF (en anglais)", extract: "Extraire le texte du PDF",
    trust: ["Traitement dans le navigateur", "Sans inscription", "Vos fichiers restent sur votre appareil"]
  },
  es: {
    skip: "Ir al contenido", guides: "Guías de PDF (en inglés)", extract: "Extraer texto del PDF",
    trust: ["Procesamiento en el navegador", "Sin registro", "Tus archivos se quedan en tu dispositivo"]
  }
};

for (const { locale, key } of allLocalizedPaths()) {
  const data = getLocalizedPage(locale, key);
  if (!data) throw new Error("Missing localized content: " + locale + "/" + key);
  const copy = labels[locale];
  const english = englishPath(key);
  const toolHref = english.startsWith("/topics/") ? SEARCH_INTENT_PAGES[english.slice(1) + ".html"].tool[0] : english;
  const toolKey = Object.keys(ENGLISH_PATHS).find((name) => ENGLISH_PATHS[name] === toolHref);
  const action = toolHref === "/tools/extract-pdf-text" ? copy.extract : getLocalizedPage(locale, toolKey)?.cta;
  if (!action) throw new Error("Missing localized action for " + locale + ": " + toolHref);
  const dir = path.join(dist, locale);
  await mkdir(dir, { recursive: true });
  const canonical = origin + localePagePath(locale, key);
  const languageLinks = Object.keys(LOCALES).filter((other) => other !== locale)
    .map((other) => `<a lang="${other}" href="${localePagePath(other, key)}">${LOCALES[other].name}</a>`).join(" · ");

  const sections = data.sections.map(([heading, text]) => `<section class="section alt"><div class="container content-narrow"><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(text)}</p></div></section>`).join("");
  const links = PAGE_KEYS.filter((other) => other !== key).slice(0, 5).map((other) => {
    const otherData = getLocalizedPage(locale, other);
    return `<li><a href="${localePagePath(locale, other)}">${escapeHtml(otherData.h1)}</a></li>`;
  }).join("");

  const html = `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(data.title)}</title>
<meta name="description" content="${escapeAttribute(data.description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/css/${stylesheet}">
<script src="/assets/js/${common}" defer></script>
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:site_name" content="FreePDF Tools">
<meta property="og:title" content="${escapeAttribute(data.title)}"><meta property="og:description" content="${escapeAttribute(data.description)}"><meta property="og:url" content="${canonical}">
<meta property="og:image" content="${origin}/assets/images/freepdf-tools-social.jpg">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeAttribute(data.title)}"><meta name="twitter:description" content="${escapeAttribute(data.description)}"><meta name="twitter:image" content="${origin}/assets/images/freepdf-tools-social.jpg">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: data.title,
    description: data.description,
    url: canonical,
    inLanguage: locale,
    isPartOf: { "@type": "WebSite", name: "FreePDF Tools", url: origin + "/" }
  }).replace(/</g, "\\u003c")}</script>
</head>
<body>
<a class="skip-link" href="#main">${copy.skip}</a>
<header class="site-header"><div class="container header-inner">
<a class="logo" href="/"><span class="logo-mark" aria-hidden="true">PDF</span><span>FreePDF Tools</span></a>
<nav class="main-nav" aria-label="Language navigation"><a href="/de/">DE</a><a href="/fr/">FR</a><a href="/es/">ES</a></nav>
</div></header>
<main id="main">
<section class="hero"><div class="container hero-grid"><div>
<span class="eyebrow">${escapeHtml(data.eyebrow)}</span>
<h1>${escapeHtml(data.h1)}</h1>
<p class="lead">${escapeHtml(data.lead)}</p>
<div class="hero-actions"><a class="button" href="${toolHref}" hreflang="en">${escapeHtml(action)} →</a><a class="button secondary" href="/guides/" hreflang="en">${copy.guides}</a></div>
</div>
<aside class="trust-card"><strong>FreePDF Tools</strong><ul class="trust-list">${copy.trust.map(text => `<li><span class="check" aria-hidden="true">✓</span><span>${text}</span></li>`).join("")}</ul></aside>
</div></section>
${sections}
<section class="section"><div class="container content-narrow"><h2>${{de:"Weitere PDF-Aufgaben",fr:"Autres outils PDF",es:"Más herramientas PDF"}[locale]}</h2><ul class="footer-links">${links}</ul><p><a lang="en" href="${english}">English</a> · ${languageLinks}</p></div></section>
</main>
<footer class="site-footer"><div class="container"><div class="footer-bottom"><span>© ${new Date().getUTCFullYear()} FreePDF Tools</span><span>${copy.trust[0]}</span></div></div></footer>
</body></html>`;

  const pagePath = localePagePath(locale, key);
  const relativePage = pagePath.replace(new RegExp("^/" + locale + "/"), "");
  const outputFile = pagePath.endsWith("/")
    ? path.join(dist, locale, relativePage, "index.html")
    : path.join(dist, locale, relativePage + ".html");
  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, html, "utf8");
}

console.log("Generated localized DE/FR/ES landing pages: " + allLocalizedPaths().length);

function escapeAttribute(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
