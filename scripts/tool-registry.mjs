// Display order, searchable terms and 24-unit SVG paths for the tool directory.
// The build also uses these paths and labels for SEO, links and the sitemap.
export const toolRegistry = Object.freeze([
  {
    id: "merge-pdf", path: "tools/merge-pdf.html", label: "Merge PDF", category: "pdf",
    icon: "M4 3v3c0 5 8 4 8 10v5M20 3v3c0 5-8 4-8 10m-5 0 5 5 5-5",
    description: "Combine multiple PDFs into one file.",
    keywords: ["merge pdf", "merge pdf online", "combine pdf files", "pdf merger", "merge pdf free", "join"]
  },
  {
    id: "split-pdf", path: "tools/split-pdf.html", label: "Split PDF", category: "pdf",
    icon: "M12 21v-6C12 9 4 11 4 5V3m0 0 4 4M4 3 1 7m11 8c0-6 8-4 8-10V3m-4 4 4-4 3 4",
    description: "Extract a range or save each page separately.",
    keywords: ["split pdf", "split pdf online", "extract pdf pages", "pdf splitter", "separate pdf pages", "divide"]
  },
  {
    id: "compress-pdf", path: "tools/compress-pdf.html", label: "Compress PDF", category: "pdf",
    icon: "M3 3l6 6m-6 0h6V3m12 18-6-6m0 6v-6h6M3 21l6-6m-6 0h6v6M21 3l-6 6m0-6v6h6",
    description: "Reduce PDF size for uploads or email.",
    keywords: ["compress pdf", "pdf compressor", "reduce pdf file size", "compress pdf to 100kb", "compress pdf to 200kb", "compress pdf to 500kb", "compress pdf to 1mb", "target size", "shrink", "smaller"]
  },
  {
    id: "organize-pdf", path: "tools/organize-pdf.html", label: "Organize PDF", category: "pdf",
    icon: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7m-3.5-3.5v7",
    description: "Reorder pages or remove unwanted ones.",
    keywords: ["organize pdf", "reorder pdf pages", "delete pdf pages", "organize pdf online", "pdf page organizer", "arrange pages in pdf", "move", "sort", "organise"]
  },
  {
    id: "pdf-to-word", path: "tools/pdf-to-word.html", label: "PDF to Word", category: "convert",
    icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6v6h6M8 11l2 7 2-5 2 5 2-7",
    description: "Turn PDF text into an editable Word document.",
    keywords: ["pdf to word", "pdf to word converter", "convert pdf to word", "pdf to docx", "pdf word conversion", "OCR scanned"]
  },
  {
    id: "word-to-pdf", path: "tools/word-to-pdf.html", label: "Word to PDF", category: "convert",
    icon: "M12 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8l6 6v3m-6-9v6h6M8 10h3m-3 4h4m-4 4h2m4-1h8m-3-3 3 3-3 3",
    description: "Convert DOC, DOCX and other documents to PDF.",
    keywords: ["word to pdf", "docx to pdf", "doc to pdf", "convert word to pdf", "word pdf converter", "txt", "rtf", "odt", "html"]
  },
  {
    id: "jpg-to-pdf", path: "tools/jpg-to-pdf.html", label: "JPG / PNG to PDF", category: "convert",
    icon: "M13 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 17l6-6 4 4 4-4 2 2M8 7h.1M15 18h7m-3-3 3 3-3 3",
    description: "Combine photos or scans into a PDF.",
    keywords: ["jpg to pdf", "png to pdf", "jpg to pdf online", "image to pdf", "convert images to pdf", "jpeg to pdf", "photo to pdf", "picture"]
  },
  {
    id: "pdf-to-image", path: "tools/pdf-to-image.html", label: "PDF to JPG / PNG", category: "convert",
    icon: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 18l6-6 4 4 4-5 4 4M9 8a1 1 0 1 0 0 .1",
    description: "Save selected pages as individual images.",
    keywords: ["pdf to jpg", "pdf to png", "pdf to image", "convert pdf to jpg", "convert pdf pages to images", "pdf to jpeg", "picture"]
  },
  {
    id: "sign-pdf", path: "tools/sign-pdf.html", label: "Sign PDF", category: "pdf",
    icon: "M4 15 16 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 19l-6 2zM14 5l4 4M12 21c3-5 5 2 10-2",
    description: "Draw or type a signature and place it on a page.",
    keywords: ["sign pdf online", "sign pdf free", "add signature to pdf", "draw signature on pdf", "type signature on pdf"]
  },
  {
    id: "rotate-pdf", path: "tools/rotate-pdf.html", label: "Rotate PDF", category: "pdf",
    icon: "M21 4v6h-6M21 10a9 9 0 1 0-1 7M10 9h4v6h-4Z",
    description: "Turn sideways pages or rotate the whole PDF.",
    keywords: ["rotate pdf", "rotate pdf online", "rotate pdf pages", "pdf page rotator", "fix sideways pdf", "90 180 270"]
  },
  {
    id: "protect-pdf", path: "tools/protect-pdf.html", label: "Protect PDF", category: "pdf",
    icon: "M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 0 1 10 0v3m-5 4v3",
    description: "Require a password to open your PDF.",
    keywords: ["protect pdf", "password protect pdf", "encrypt pdf", "secure pdf", "pdf password protection", "lock"]
  },
  {
    id: "unlock-pdf", path: "tools/unlock-pdf.html", label: "Unlock PDF", category: "pdf",
    icon: "M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 0 1 10-1m-5 8v3",
    description: "Save a copy using a password you know.",
    keywords: ["unlock pdf", "unlock pdf online", "remove pdf password", "password protected pdf", "decrypt pdf"]
  },
  {
    id: "ocr-pdf", path: "tools/ocr-pdf.html", label: "OCR Scanned PDF", category: "pdf",
    icon: "M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 10V8h8v2m-4-2v8m-2 0h4",
    description: "Read scanned text and export it to TXT or Word.",
    keywords: ["ocr pdf", "pdf ocr", "scanned pdf to text", "scanned pdf to word", "ocr pdf to word", "recognize"]
  },
  {
    id: "extract-pdf-text", path: "tools/extract-pdf-text.html", label: "Extract PDF Text", category: "pdf",
    icon: "M4 4h16M4 9h10M4 14h8M4 19h5m9-7v9m-3-3 3 3 3-3",
    description: "Copy selectable text or save a plain text file.",
    keywords: ["extract text from pdf", "pdf text extractor", "extract pdf text online", "copy text from pdf", "pdf to text", "txt"]
  },
  {
    id: "crop-pdf", path: "tools/crop-pdf.html", label: "Crop PDF", category: "pdf",
    icon: "M6 2v16h16M2 6h16v16M10 14l12-12",
    description: "Hide page edges by adjusting the margins.",
    keywords: ["crop pdf", "crop pdf pages", "crop pdf online", "trim pdf margins", "remove pdf borders"]
  },
  {
    id: "watermark-pdf", path: "tools/watermark-pdf.html", label: "Watermark PDF", category: "pdf",
    icon: "M12 2S4 11 4 15a8 8 0 0 0 16 0c0-4-8-13-8-13ZM8 15q0 3 3 4",
    description: "Add text to pages with a custom angle and opacity.",
    keywords: ["watermark pdf", "add watermark to pdf", "pdf watermark online", "watermark pdf free", "confidential pdf watermark"]
  },
  {
    id: "add-page-numbers", path: "tools/add-page-numbers.html", label: "Add Page Numbers", category: "pdf",
    icon: "M10 3 6 21M18 3l-4 18M4 9h17M3 15h17",
    description: "Choose where numbering starts and appears.",
    keywords: ["add page numbers to pdf", "pdf page numbers", "number pdf pages", "add pdf page numbers online", "pdf numbering"]
  },
  {
    id: "remove-pdf-metadata", path: "tools/remove-pdf-metadata.html", label: "Remove PDF Metadata", category: "pdf",
    icon: "M11 21H6q-2 0-2-2V5q0-2 2-2h12q2 0 2 2v6M8 8h8m-8 4h3m4 3 6 6m0-6-6 6",
    description: "Clear author, title and other document properties.",
    keywords: ["remove pdf metadata", "clean pdf metadata", "pdf metadata remover", "remove author from pdf", "pdf metadata cleaner", "privacy"]
  },
  {
    id: "photo-compressor", path: "tools/photo-compressor.html", label: "Photo Compressor", category: "images",
    icon: "M2 8V3h5m10 0h5v5M2 16v5h5m10 0h5v-5M6 16l4-5 3 4 3-3 2 4Zm10-8h.1",
    description: "Resize photos for limits like 20 KB, 50 KB or 100 KB.",
    keywords: ["compress image", "photo compressor", "compress photo to 20kb", "compress image to 50kb", "compress jpg to 100kb", "reduce file size", "png", "webp", "jpeg"],
    guide: "guides/compress-photo-to-20kb.html", guideLabel: "How to Compress a Photo to 20KB, 50KB or 100KB", lastmod: "2026-10-05"
  },
  {
    id: "signature-resizer", path: "tools/signature-resizer.html", label: "Signature Resizer", category: "images",
    icon: "M3 16C16-4 8 2 6 10s-2 12 5 3c-1 8 6-4 5 0s4 2 6 1M3 21h18",
    description: "Crop and resize a signature image for a form.",
    keywords: ["signature resize", "signature compressor", "signature 50kb", "signature 100kb", "resize signature image", "compress"],
    guide: "guides/resize-signature-for-forms.html", guideLabel: "How to Resize a Signature for Online Forms", lastmod: "2026-10-05"
  },
  {
    id: "passport-id-photo-maker", path: "tools/passport-id-photo-maker.html", label: "Passport & ID Photo Maker", category: "images",
    icon: "M5 2h14q2 0 2 2v16q0 2-2 2H5q-2 0-2-2V4q0-2 2-2ZM8.5 9a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M6 19c0-6 12-6 12 0",
    description: "Frame an ID photo to the required dimensions.",
    keywords: ["passport photo maker", "passport photo size", "id photo maker", "35x45 photo", "2x2 passport photo", "passport photo resize"],
    guide: "guides/passport-id-photo-size.html", guideLabel: "How to Resize a Passport or ID Photo", lastmod: "2026-10-05"
  },
  {
    id: "thumb-impression-resizer", path: "tools/thumb-impression-resizer.html", label: "Thumb Impression Resizer", category: "images",
    icon: "M2 12a10 10 0 1 1 20 0v4M5 19q1-2 1-7a6 6 0 0 1 12 0q0 5 2 7M8 21q2-3 2-9a2 2 0 0 1 4 0q0 6 3 9m-5-3v4",
    description: "Trim and size a thumbprint scan for an application.",
    keywords: ["thumb impression resize", "thumb impression compressor", "thumb impression size", "thumb impression 50kb", "thumb impression image resize", "fingerprint"],
    guide: "guides/resize-thumb-impression.html", guideLabel: "How to Resize a Thumb Impression for Online Forms", lastmod: "2026-10-05"
  },
  {
    id: "handwritten-declaration-resizer", path: "tools/handwritten-declaration-resizer.html", label: "Handwritten Declaration Resizer", category: "images",
    icon: "M19 13v7q0 2-2 2H5q-2 0-2-2V5q0-2 2-2h8m-6 5h4M7 18h7m-3-4 1-4 8-8 3 3-8 8Z",
    description: "Remove blank margins and reduce scan size.",
    keywords: ["handwritten declaration resize", "handwritten declaration compressor", "handwritten declaration 50kb", "handwritten declaration image size", "declaration image resize", "compress"],
    guide: "guides/resize-handwritten-declaration.html", guideLabel: "How to Resize a Handwritten Declaration for an Online Form", lastmod: "2026-10-05"
  }
]);

export const toolPaths = toolRegistry.map((tool) => tool.path);
