# FreePDF Tools

Free PDF, document and image tools that run in your browser. No account is required. Selected files stay on the device, and the pages that process them do not load advertising.

**Live site:** [freepdfconverter-all-in-one.pages.dev](https://freepdfconverter-all-in-one.pages.dev/)

## Included tools

The searchable home page lists 23 tools: 14 PDF tasks, four converters and five image/form tools. Press `/` to search, then use Down Arrow and Enter to open a result.

- Merge PDF
- Split / extract PDF pages
- Unlock password-protected PDFs with a known password
- Protect PDFs with a password and 256-bit encryption, plus common print/copy/edit permissions
- Rotate PDF pages
- JPG / PNG to PDF
- PDF to JPG / PNG
- Compress PDF (lossless or target size; target mode rasterizes pages and can remove selectable text and links)
- Sign PDF with a visual signature
- Text watermark PDF
- Organize, reorder and delete PDF pages
- Add page numbers to PDF
- Remove common PDF metadata
- Crop PDF pages
- Extract selectable PDF text
- OCR scanned PDF pages locally with English, German, French or Spanish language models
- PDF to Word (editable modern `.docx` for text-based PDFs, with optional multilingual OCR fallback)
- Word / document to PDF: Microsoft Word 97-2003 `.doc` and modern `.docx`/`.docm`/`.dotx`/`.dotm`, plus ODT, RTF, TXT and HTML
- Compress and resize photos
- Prepare a signature image
- Make a passport or ID photo
- Resize a thumb impression
- Resize a handwritten declaration

There are 39 English guides, 21 English topic articles, their indexes and 63 German, French and Spanish landing and topic pages. Translated pages link to the corresponding English tools.

Check the output before submitting it. Word conversion reconstructs text rather than reproducing every layout. Paragraphs that need device fonts may appear as images, and OCR can misread text. Edits in the OCR result are included in text and DOCX exports. File-size targets are not guaranteed. Fixed-size image exports report an over-limit result rather than shrinking a required pixel box.

Custom size limits use whole KB: 10 to 50,000 for images and 50 to 50,000 for PDFs. For image sizes in mm or cm, the selected DPI converts the measurement to pixels. Each entered dimension must correspond to 32 to 6,000 pixels. Invalid settings stop the download so you can correct them.

## Verify the privacy model

The browser reads selected files through the File API and passes their bytes directly to the local PDF/document libraries. There is no application upload endpoint or server-side conversion job. See the live [technical explanation](https://freepdfconverter-all-in-one.pages.dev/how-local-processing) and inspect `assets/js/` to verify each workflow.

PDF processing uses self-hosted pdf-lib, Mozilla PDF.js, JSZip and QPDF WebAssembly. The build also copies the MS-DOC parser, Tesseract.js and English, German, French and Spanish OCR models from installed dependencies. Check network activity with a synthetic file: requests for those public assets are expected; file uploads are not.

Cloudflare Pages adds its Web Analytics script to deployed pages, including tools. Its page-view and performance requests are separate from optional ads and do not require a file. See the [analytics disclosure](https://freepdfconverter-all-in-one.pages.dev/privacy#analytics).

The service worker initially caches the home page, offline fallback and essential assets. It revalidates pages and code online and caches tool dependencies on demand. Revisit a tool offline only after it and the libraries you need have loaded online. Browser storage limits and site updates can evict cached resources. Selected files, passwords and generated downloads are not placed in this cache.

## Build and verify

Use Node.js 22 as in GitHub Actions. From a POSIX shell (the verification script uses inline environment assignments):

```sh
npm install --ignore-scripts
npm run verify
```

Verification covers processing and cache policies, a public legacy Word fixture, the production build, browser script syntax and imports, local references, structured data, sitemaps, accessibility and display placements. The document fixture requires network access. To build only, set `SITE_ORIGIN=https://freepdfconverter-all-in-one.pages.dev` in your environment and run `npm run build`. Serve `dist` over localhost with clean URLs; do not open the source HTML directly. Edit templates, assets and generators, not `dist` or the generated `assets/vendor/docjs` and `assets/vendor/tesseract` copies.

## Production hosting

Use the native Cloudflare Pages Git integration: branch `main`, build command `npm run build`, output directory `dist`. Keep `SITE_ORIGIN` aligned with the public origin. Check **Production Quality** and **Live Deployment Check** for the published revision; the latter compares the site's `freepdf-build-sha` marker with GitHub.

For a separate Workers deployment only, `wrangler.jsonc` publishes `dist` with `npx wrangler deploy`. Do not configure a second deploy job against the Pages project.

## Monetization

The English home page, guides and topics can show a single optional Adsterra display placement after the content. Ads are off until the visitor opts in and can be turned off in **Ad preferences**. Google verification and the seller declaration are retained, not an automatic AdSense integration. See the [publisher checklist](docs/MONETIZATION.md).

## Search growth and external reference assets

- `docs/SEO-TRAFFIC-ROADMAP.md` defines the frozen search-growth strategy and content-quality rules.
- `docs/SEARCH-CONSOLE-WORKFLOW.md` documents the local `npm run seo:search-console -- path/to/export.csv` workflow. Keep raw exports private.
- `docs/SEARCH-CONSOLE-BASELINE-2026-09-27.md` records the first query/page performance baseline and the initial high-impression opportunities.
- `docs/EXTERNAL-REFERENCE-ASSETS.md` contains factual descriptions for legitimate software-directory, developer-resource and editorial reference opportunities. It does not use fake reviews, rankings or unsupported claims.
