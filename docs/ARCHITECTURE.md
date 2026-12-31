# FreePDF Tools Architecture

## Goal

Keep the application maintainable as the number of utilities grows. A small feature change should normally touch one tool module and, when it is a public tool, one registry entry—not a collection of unrelated pages.

## Layers

```
scripts/tool-registry.mjs
        │
        ├── homepage cards
        ├── indexable pages
        ├── SEO keywords / labels
        └── generated sitemap
        │
        ▼
tools/<tool>.html
        │  data-tool="<tool>"
        ▼
assets/js/tool-runtime.js
        │  dynamic module loading
        ▼
assets/js/tools/<tool>.tool.js
        │
        ├── ToolController (shared lifecycle)
        └── core engines (image/PDF/etc.)
```

## Patterns

### Tool Registry
`scripts/tool-registry.mjs` is the single source of truth for public tool metadata and optional guide relationships. New public tools should be added there. The build emits one crawlable link per tool; `assets/js/home.js` filters those links locally by category and search terms. When a tool has a `guide` entry, the build automatically validates the guide and generates the tool↔guide link block.

### Tool Controller
`assets/js/core/tool-controller.js` owns common page lifecycle concerns:

- file selection and drag/drop
- validation and size limits
- busy state
- action/clear button state
- status messages
- progress
- file summary
- reset lifecycle

Tool modules should not duplicate this plumbing.

### Core Engines
Reusable algorithms live under `assets/js/core/`. Image processing is centralized in `image-tool-kit.js`, form-image policies in `image-form-policy.js`, and target encoding and individual downloads in `image-form-engine.js`. Only maximum-width workflows opt into additional downscaling. Fixed-size exports report missed byte limits. Batch tools must never package user outputs into ZIP archives.

PDF.js readers use `readPdf` and `releasePdf` from `assets/js/common.js`. Release the loading task on failure and when clearing or replacing a document. A one-shot operation such as target compression should release its reader in `finally`.

### Tool Modules
Each modular tool has an isolated module under `assets/js/tools/`. The runtime can dynamically import the module from the page's `data-tool` value. The five image tools use fingerprinted static module entries instead, with stable relative imports for shared code. The runtime itself does not need to be edited when a new tool is added.

### Public pages and advertising
`scripts/inject-effective-cpm.mjs` adds a single opt-in placement after the content of eligible browsing pages only. No tool template should reference the ad loader. The service worker precaches the small site shell; public tool dependencies are cached as needed, retaining versioned module URLs. Never cache selected files or exported results.

## Adding a new tool

1. Add its metadata to `scripts/tool-registry.mjs`.
2. Add `tools/<id>.html` with `data-tool="<id>"`.
3. Add `assets/js/tools/<id>.tool.js`.
4. Reuse `ToolController` and an appropriate core engine.
5. Add a `guide`/`guideLabel` entry when the public tool has a dedicated guide; the build will wire the relationship automatically.
6. Add tests/contracts when the tool introduces a new engine or format.

The build automatically includes the tool in indexable pages, homepage cards, labels, SEO keywords and sitemap generation.

## Migration rule

Existing legacy tool scripts can continue to work while they are migrated. Do not rewrite working PDF algorithms just to change architecture. Migrate lifecycle/DOM duplication first, then extract reusable processing algorithms.

## Quality rule

A change to one tool must not require copying or editing another tool's controller, status handling, file validation, download code, homepage card, or sitemap entry.
