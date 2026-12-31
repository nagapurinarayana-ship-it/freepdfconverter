import { ToolController } from "../core/tool-controller.js?v=20261009-passport-crop-v1";
import { createImageAdjuster } from "../core/image-adjuster.js?v=20261009-passport-crop-v1";
import { loadImage } from "../core/image-tool-kit.js?v=20261009-passport-crop-v1";
import { bindImageSizeFields, downloadImageResults, encodeBestUnderTarget } from "../core/image-form-engine.js?v=20261009-passport-crop-v1";
import { targetBytesFromSelection } from "../core/image-form-policy.js?v=20261009-passport-crop-v1";

const MB = window.FreePDF.MB;
const MAX_FILE = 20 * MB;
const MAX_FILES = 20;
const MAX_TOTAL_BYTES = 100 * MB;

// Cache-bust the editor and export dependencies together: older service-worker
// caches can otherwise pair a new tool module with stale crop/export logic.
// cropFocusY is retained as a fixed compatibility value only; the interactive
// cropRect is the sole source of truth for the exported framing.
const MANUAL_CROP_FOCUS_Y = 0.5;

const PRESETS = Object.freeze({
  "35x45": { width: 35, height: 45, unit: "mm", dpi: 300, label: "35 × 45 mm" },
  "2x2": { width: 50.8, height: 50.8, unit: "mm", dpi: 300, label: "2 × 2 in / 600 × 600 px" },
  "35x35": { width: 35, height: 35, unit: "mm", dpi: 300, label: "35 × 35 mm" }
});

function revokeUrls(urls = []) {
  for (const url of urls) URL.revokeObjectURL(url);
  urls.length = 0;
}

function renderPreview(url, container, label) {
  container.textContent = "";
  const figure = document.createElement("figure");
  figure.className = "image-preview-card";
  const image = document.createElement("img");
  image.alt = label;
  image.loading = "lazy";
  image.src = url;
  figure.appendChild(image);
  container.appendChild(figure);
}

function resolvePreset(el) {
  if (el.preset.value === "custom") {
    return {
      width: Number(el.width.value || 35),
      height: Number(el.height.value || 45),
      unit: el.unit.value,
      dpi: Number(el.dpi.value || 300),
      label: "Custom size"
    };
  }
  return PRESETS[el.preset.value] || PRESETS["35x45"];
}

function updatePresetControls(el) {
  const custom = el.preset.value === "custom";
  el.customFields.hidden = !custom;
  el.dpiNote.textContent = custom
    ? "For physical dimensions, DPI determines the exported pixel dimensions."
    : "Preset uses 300 DPI to create a print-friendly pixel size. Always check the destination's current requirements.";
}

function resolveDimensions(preset) {
  return {
    width: Math.max(32, Math.round(
      preset.unit === "mm"
        ? (preset.width / 25.4) * preset.dpi
        : preset.unit === "cm"
          ? (preset.width / 2.54) * preset.dpi
          : preset.width
    )),
    height: Math.max(32, Math.round(
      preset.unit === "mm"
        ? (preset.height / 25.4) * preset.dpi
        : preset.unit === "cm"
          ? (preset.height / 2.54) * preset.dpi
          : preset.height
    ))
  };
}

function buildPassportCrop(image, aspectRatio) {
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  const sourceRatio = sourceWidth / Math.max(1, sourceHeight);

  let width = sourceWidth;
  let height = sourceHeight;

  if (sourceRatio > aspectRatio) {
    height = sourceHeight;
    width = sourceHeight * aspectRatio;
  } else {
    width = sourceWidth;
    height = sourceWidth / aspectRatio;
  }

  return {
    x: Math.max(0, (sourceWidth - width) / 2),
    y: Math.max(0, (sourceHeight - height) / 2),
    width,
    height
  };
}
function sourceForFile(file, image, url, preset) {
  const dimensions = resolveDimensions(preset);
  const aspectRatio = dimensions.width / dimensions.height;
  return {
    file,
    image,
    url,
    width: image.naturalWidth,
    height: image.naturalHeight,
    suggestedCrop: buildPassportCrop(image, aspectRatio)
  };
}

export function mount() {
  async function showActiveEditor(files, state, el, index, resetCrop = false) {
    state.activeIndex = Math.max(0, Math.min(index, files.length - 1));
    const file = files[state.activeIndex];

    if (!state.images) state.images = [];
    let cached = state.images.find((entry) => entry.file === file);
    if (!cached) {
      cached = { file, image: await loadImage(file) };
      state.images.push(cached);
    }

    const preset = resolvePreset(el);
    const source = sourceForFile(
      file,
      cached.image,
      state.previewUrls[state.activeIndex],
      preset
    );
    state.editorSources[state.activeIndex] = source;

    if (resetCrop) {
      state.cropSelections[state.activeIndex] = null;
    }

    const savedCrop = state.cropSelections[state.activeIndex] || source.suggestedCrop;
    el.passportAdjuster.hidden = false;

    if (!state.editor) {
      state.editor = createImageAdjuster({
        container: el.passportAdjuster,
        aspectRatio: source.width / source.height,
        label: "Passport photo framing",
        instructions: "Drag to move · pinch or wheel to zoom. Keep the full head, chin and shoulders inside the guide.",
        guideType: "passport"
      });
      state.editor.setOnChange((crop) => {
        state.cropSelections[state.activeIndex] = crop;
      });
    }

    state.editor.setAspectRatio(source.suggestedCrop.width / source.suggestedCrop.height);
    state.editor.setSource(source, source.suggestedCrop, savedCrop);
    state.editor.getNavigationApi().setNavigation({
      index: state.activeIndex,
      count: files.length,
      onPrevious: () => showActiveEditor(files, state, el, state.activeIndex - 1),
      onNext: () => showActiveEditor(files, state, el, state.activeIndex + 1)
    });
  }

  const controller = new ToolController({
    multiple: true,
    maxFiles: MAX_FILES,
    maxTotalFileBytes: MAX_TOTAL_BYTES,
    maxTotalFileMessage: "Keep the batch below 100 MB for reliable browser processing.",
    selectors: {
      zone: "#dropZone",
      input: "#photoFile",
      summary: "#fileSummary",
      action: "#createButton",
      clear: "#clearButton",
      progress: "#progressBar",
      status: "#toolStatus",
      originalSize: "#originalSize",
      preset: "#preset",
      customFields: "#customFields",
      width: "#photoWidth",
      height: "#photoHeight",
      unit: "#photoUnit",
      dpi: "#photoDpi",
      dpiNote: "#dpiNote",
      targetSize: "#targetSize",
      customTargetWrap: "#customTargetWrap",
      customTarget: "#customTarget",
      inputPreview: "#inputPreview",
      outputPreview: "#outputPreview",
      outputSummary: "#outputSummary",
      resultList: "#resultList",
      batchCount: "#batchCount",
      batchSize: "#batchSize",
      passportAdjuster: "#passportAdjuster"
    },
    maxFileBytes: MAX_FILE,
    accept: (file) => /^image\/(jpeg|png|webp)$/i.test(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name),
    invalidTypeMessage: "Choose JPG, PNG or WebP images only.",
    maxFileMessage: "Each source image must be 20 MB or smaller.",
    emptySummary: "No photos selected",
    initialMessage: "Choose a photo. Processing stays on your device.",
    readyMessage: "Ready. Check the size and framing before creating your photos. If a file exceeds the limit at the required dimensions, it will be marked over limit.",
    readErrorMessage: "One or more selected images could not be read by your browser.",
    onFilesSelected: async ({ files, state, el }) => {
      revokeUrls(state.previewUrls || []);
      revokeUrls(state.outputUrls || []);
      state.previewUrls = files.map((file) => URL.createObjectURL(file));
      state.outputUrls = [];
      state.images = [];
      state.editorSources = [];
      state.cropSelections = [];
      state.activeIndex = 0;

      if (state.previewUrls[0]) {
        renderPreview(state.previewUrls[0], el.inputPreview, files[0].name);
      }

      el.batchCount.textContent = files.length + " selected";
      el.batchSize.textContent = window.FreePDF.formatBytes(
        files.reduce((sum, file) => sum + file.size, 0)
      );
      el.outputSummary.textContent = "Not processed yet";
      el.resultList.textContent = "";

      await showActiveEditor(files, state, el, 0);
    },
    onReset: ({ state, el }) => {
      revokeUrls(state.previewUrls || []);
      revokeUrls(state.outputUrls || []);
      state.previewUrls = [];
      state.outputUrls = [];
      state.images = [];
      state.editorSources = [];
      state.cropSelections = [];
      state.editor?.destroy?.();
      state.editor = null;
      state.activeIndex = 0;

      el.passportAdjuster.textContent = "";
      el.batchCount.textContent = "0 selected";
      el.batchSize.textContent = "0 B";
      el.outputSummary.textContent = "Not processed yet";
      el.resultList.textContent = "";
      el.inputPreview.textContent = "";
      el.outputPreview.textContent = "";
      updatePresetControls(el);
    },
    onProcess: async (context) => {
      const { files, state, el, setProgress, setStatus } = context;
      const preset = resolvePreset(el);
      const targetBytes = targetBytesFromSelection(el.targetSize.value, el.customTarget.value);
      const mime = "image/jpeg";

      revokeUrls(state.outputUrls || []);
      state.outputUrls = [];

      const results = [];

      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        setStatus(
          "Preparing " + (index + 1) + " of " + files.length + " — " + file.name,
          "info"
        );

        const cached = state.images.find((entry) => entry.file === file);
        const image = cached?.image || await loadImage(file);

        const dimensions = resolveDimensions(preset);

        const result = await encodeBestUnderTarget({
          image,
          dimensions,
          mime,
          targetBytes,
          cropMode: "fill",
          background: "white",
          cropRect: state.cropSelections[index] || buildPassportCrop(
            image,
            dimensions.width / dimensions.height
          ),
          cropFocusY: MANUAL_CROP_FOCUS_Y,
          allowDownscale: false,
          setProgress,
          progressStart: (index / files.length) * 80,
          progressEnd: ((index + 1) / files.length) * 80
        });

        if (!result) throw new Error("encode-failed");

        const url = URL.createObjectURL(result.blob);
        state.outputUrls.push(url);
        results.push({ file, url, ...result });

        if (index === 0) {
          renderPreview(url, el.outputPreview, "Prepared ID photo preview for " + file.name);
        }
      }

      downloadImageResults(context, results, { suffix: "id-photo", targetBytes, detail: preset.label });
    },
    onError: (error, { setStatus }) => {
      setStatus(
        error?.message === "encode-failed"
          ? "The browser could not encode the photo. Try a larger target size."
          : "The selected photo could not be prepared in your browser.",
        "error"
      );
    }
  });

  controller.mount();
  bindImageSizeFields(controller.el);

  controller.el.preset.addEventListener("change", async () => {
    updatePresetControls(controller.el);
    if (controller.ready && controller.files.length) {
      await showActiveEditor(controller.files, controller.state, controller.el, controller.state.activeIndex || 0, true);
    }
  });

  controller.el.width.addEventListener("input", async () => {
    if (controller.ready && controller.files.length && controller.el.preset.value === "custom") {
      await showActiveEditor(controller.files, controller.state, controller.el, controller.state.activeIndex || 0, true);
    }
  });
  controller.el.height.addEventListener("input", async () => {
    if (controller.ready && controller.files.length && controller.el.preset.value === "custom") {
      await showActiveEditor(controller.files, controller.state, controller.el, controller.state.activeIndex || 0, true);
    }
  });
  controller.el.unit.addEventListener("change", async () => {
    if (controller.ready && controller.files.length && controller.el.preset.value === "custom") {
      await showActiveEditor(controller.files, controller.state, controller.el, controller.state.activeIndex || 0, true);
    }
  });
  controller.el.dpi.addEventListener("change", async () => {
    if (controller.ready && controller.files.length && controller.el.preset.value === "custom") {
      await showActiveEditor(controller.files, controller.state, controller.el, controller.state.activeIndex || 0, true);
    }
  });

  updatePresetControls(controller.el);
}
