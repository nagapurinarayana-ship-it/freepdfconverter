import { chooseExtension, clampPixels, DIMENSION_LIMITS, isTargetReached, pixelsFromPhysical, QUALITY_LADDER, reductionPercent, WIDTH_LADDER } from "./image-form-policy.js";
import { createCanvas, drawContain, drawCover, drawSourceCrop, makeBlob } from "./image-tool-kit.js";

export function bindImageSizeFields(el) {
  const unit = el.dimensionUnit || el.unit;
  const { minPx, maxPx } = DIMENSION_LIMITS;

  function sync() {
    const mode = el.dimensionMode?.value;
    const useDimensions = mode !== "original" && (!el.preset || el.preset.value === "custom");
    const physical = unit.value !== "px";
    el.customTargetWrap.hidden = el.targetSize.value !== "custom";
    el.customTarget.disabled = el.customTargetWrap.hidden;
    unit.disabled = !useDimensions;
    el.width.disabled = !useDimensions;
    el.height.disabled = !useDimensions || mode === "max-width";
    el.dpi.disabled = !useDimensions || !physical;
    el.dpi.closest("label").hidden = !physical;

    // Physical inputs can be fractional. Apply pixel bounds after conversion.
    for (const field of [el.width, el.height]) {
      field.step = physical ? "any" : "1";
      field.min = physical ? "0" : String(minPx);
      field.max = physical ? "" : String(maxPx);
      const px = pixelsFromPhysical(field.value, unit.value, el.dpi.value);
      field.setCustomValidity(physical && field.value && (!px || px < minPx || px > maxPx)
        ? `Enter a size that converts to ${minPx}-${maxPx} pixels at ${el.dpi.value} DPI.`
        : "");
    }
  }

  for (const field of [el.customTarget, el.width, el.height]) field.required = true;
  for (const select of [el.targetSize, el.dimensionMode, el.preset, unit, el.dpi]) {
    select?.addEventListener("change", sync);
  }
  el.width.addEventListener("input", sync);
  el.height.addEventListener("input", sync);
  sync();
}

function renderImage({ image, width, height, mime, cropMode, background, cropFocusX, cropFocusY, cropRect }) {
  const alpha = mime !== "image/jpeg" && background !== "white";
  const result = createCanvas(image, { width, height, alpha });
  const ctx = result.ctx;

  if (background === "white" || mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }

  if (cropRect) drawSourceCrop(image, ctx, width, height, cropRect);
  else if (cropMode === "fill") drawCover(image, ctx, width, height, cropFocusX, cropFocusY);
  else drawContain(image, ctx, width, height);

  return result.canvas;
}

export async function encodeBestUnderTarget({
  image,
  dimensions,
  mime,
  targetBytes,
  cropMode,
  background,
  setProgress = () => {},
  progressStart = 0,
  progressEnd = 100,
  cropFocusX = 0.5,
  cropFocusY = 0.5,
  cropRect = null,
  allowDownscale = false
}) {
  if (!allowDownscale && Math.max(dimensions.width, dimensions.height) > DIMENSION_LIMITS.maxPx) {
    throw new Error("dimensions-too-large");
  }
  let best = null;
  const widthLadder = allowDownscale ? WIDTH_LADDER : [1.00];

  for (let widthIndex = 0; widthIndex < widthLadder.length; widthIndex += 1) {
    const factor = widthLadder[widthIndex];
    const width = allowDownscale ? clampPixels(dimensions.width * factor, dimensions.width) : dimensions.width;
    const height = allowDownscale ? clampPixels(dimensions.height * factor, dimensions.height) : dimensions.height;
    const canvas = renderImage({ image, width, height, mime, cropMode, background, cropFocusX, cropFocusY, cropRect });

    if (mime === "image/png") {
      const blob = await makeBlob(canvas, mime);

      if (!best || blob.size < best.blob.size) {
        best = { blob, width, height, quality: null };
      }

      if (isTargetReached(blob.size, targetBytes)) {
        return { ...best, reached: true };
      }

      setProgress(
        progressStart + ((widthIndex + 1) / widthLadder.length) * (progressEnd - progressStart)
      );
      continue;
    }

    let low = 0.20;
    let high = 0.95;
    let bestUnder = null;
    let bestAny = null;

    // Test the highest quality first. Once one fits, only refine the gap above it.
    for (const quality of [high, ...QUALITY_LADDER, low]) {
      const blob = await makeBlob(canvas, mime, quality);

      if (!bestAny || blob.size < bestAny.blob.size) {
        bestAny = { blob, width, height, quality };
      }

      if (blob.size <= targetBytes) {
        bestUnder = { blob, width, height, quality };
        low = quality;
        break;
      }
      high = quality;
    }

    for (let iteration = 0; iteration < 5 && low < high; iteration += 1) {
      const quality = (low + high) / 2;
      const blob = await makeBlob(canvas, mime, quality);

      if (!bestAny || blob.size < bestAny.blob.size) {
        bestAny = { blob, width, height, quality };
      }

      if (blob.size <= targetBytes) {
        if (!bestUnder || quality > bestUnder.quality) {
          bestUnder = { blob, width, height, quality };
        }
        low = quality;
      } else {
        high = quality;
      }
    }

    const candidate = bestUnder || bestAny;
    if (candidate && (!best || Math.abs(candidate.blob.size - targetBytes) < Math.abs(best.blob.size - targetBytes))) {
      best = candidate;
    }

    if (bestUnder) return { ...bestUnder, reached: true };

    setProgress(
      progressStart + ((widthIndex + 1) / widthLadder.length) * (progressEnd - progressStart)
    );
  }

  return best ? { ...best, reached: false } : null;
}

export function downloadImageResults(context, results, { suffix, targetBytes, detail }) {
  const { el, formatBytes, safeBaseName, downloadBlob, setProgress, setStatus } = context;
  const limit = formatBytes(targetBytes);
  const missed = results.some(result => !result.reached);
  el.outputSummary.textContent = [
    results.length === 1 ? "1 file prepared" : results.length + " files prepared",
    detail,
    limit + " maximum",
    missed ? "over limit" : "target met"
  ].filter(Boolean).join(" · ");

  el.resultList.replaceChildren();
  for (const { file, blob, url, width, height, reached } of results) {
    const row = document.createElement("div");
    row.className = "result-row";
    const name = document.createElement("strong");
    name.textContent = file.name;
    const info = document.createElement("span");
    const reduction = reductionPercent(file.size, blob.size);
    info.textContent = formatBytes(file.size) + " → " + formatBytes(blob.size) +
      " · " + width + "×" + height + " px" +
      (reduction >= 0.1 ? " · " + reduction.toFixed(1) + "% smaller" : "") +
      (reached ? " · target met" : " · over " + limit + " limit");
    const link = document.createElement("a");
    link.href = url;
    link.download = safeBaseName(file.name) + "-" + suffix + "." + chooseExtension(blob.type);
    link.textContent = "Download";
    row.append(name, info, link);
    el.resultList.appendChild(row);
    downloadBlob(blob, link.download);
  }

  setProgress(100);
  if (missed) {
    setStatus(results.length === 1
      ? "Download started, but your image exceeds " + limit + ". Check the size before submitting."
      : "Some files exceed " + limit + ". Check each download below before submitting.", "info");
  } else {
    setStatus(results.length === 1 ? "Done — your image download has started." :
      "Done — " + results.length + " files prepared. Allow multiple downloads or save each file below.", "success");
  }
}
