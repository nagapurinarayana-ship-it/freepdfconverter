import assert from "node:assert/strict";
import { bindImageSizeFields, encodeBestUnderTarget } from "../assets/js/core/image-form-engine.js";
import { makeBlob } from "../assets/js/core/image-tool-kit.js";
import {
  CUSTOM_TARGET_KB,
  PHOTO_TARGET_PRESETS,
  QUALITY_LADDER,
  WIDTH_LADDER,
  clampPixels,
  clampTargetKb,
  isTargetReached,
  pixelsFromPhysical,
  reductionPercent,
  resolveDimensions,
  targetBytesFromSelection
} from "../assets/js/core/image-form-policy.js";

assert.deepEqual(
  PHOTO_TARGET_PRESETS.map((item) => item.bytes),
  [10240, 20480, 51200, 102400, 204800, 512000, 1048576, 2097152]
);
assert.equal(QUALITY_LADDER.length >= 10, true);
assert.equal(WIDTH_LADDER.length >= 6, true);
assert.equal(clampTargetKb("invalid"), 100);
assert.equal(clampTargetKb(1), CUSTOM_TARGET_KB.min);
assert.equal(clampTargetKb(60000), CUSTOM_TARGET_KB.max);
assert.equal(targetBytesFromSelection("200", 100), 200 * 1024);
assert.equal(targetBytesFromSelection("custom", 25), 25 * 1024);
assert.equal(isTargetReached(100000, 100000), true);
assert.equal(isTargetReached(100001, 100000), false);
assert.equal(reductionPercent(1000, 250), 75);
assert.equal(reductionPercent(1000, 1200), 0);
assert.equal(pixelsFromPhysical(35, "mm", 300), 413);
assert.equal(pixelsFromPhysical(3.5, "cm", 300), 413);
assert.equal(clampPixels(9000, 1600), 6000);
assert.deepEqual(
  resolveDimensions({
    mode: "max-width",
    width: 800,
    height: 1200,
    unit: "px",
    dpi: 96,
    sourceWidth: 1600,
    sourceHeight: 1200,
    keepAspect: true
  }),
  { width: 800, height: 600 }
);
assert.deepEqual(
  resolveDimensions({
    mode: "original",
    width: 35,
    height: 45,
    unit: "mm",
    dpi: 300,
    sourceWidth: 1200,
    sourceHeight: 800,
    keepAspect: true
  }),
  { width: 1200, height: 800 }
);

const field = value => Object.assign(new EventTarget(), {
  value,
  setCustomValidity(message) { this.validationMessage = message; }
});
const fields = {
  targetSize: field("custom"), customTarget: field("4"), customTargetWrap: {},
  width: field("3.5"), height: field("52"), dimensionUnit: field("cm"),
  dimensionMode: field("physical"), dpi: Object.assign(field("300"), { closest: () => ({}) })
};
bindImageSizeFields(fields);
assert.equal(fields.width.validationMessage, "", "a 3.5 cm width is valid even though 3.5 pixels is not");
assert.match(fields.height.validationMessage, /6000 pixels/, "check the converted height before clamping");
fields.dpi.value = "150";
fields.dpi.dispatchEvent(new Event("change"));
assert.equal(fields.height.validationMessage, "", "recheck the same measurement when DPI changes");
fields.targetSize.value = "100";
fields.targetSize.dispatchEvent(new Event("change"));
assert.equal(fields.customTarget.disabled, true, "an invalid hidden custom target must not block a preset");
fields.dimensionMode.value = "max-width";
fields.dimensionMode.dispatchEvent(new Event("change"));
assert.equal(fields.height.disabled, true, "ignore the old height when limiting just the width");

let draws = 0;
let encodes = 0;
globalThis.document = {
  createElement() {
    return {
      getContext: () => ({ fillRect() {}, drawImage() { draws++; } }),
      toBlob(done, type, quality = 1) {
        encodes++;
        done({ type, size: Math.round(this.width * this.height * quality) });
      }
    };
  }
};
const options = {
  image: { naturalWidth: 600, naturalHeight: 400 },
  dimensions: { width: 600, height: 400 },
  mime: "image/jpeg"
};
const roomy = await encodeBestUnderTarget({ ...options, targetBytes: 300000 });
assert.equal(roomy.reached, true);
assert.equal(encodes, 1, "no redundant re-encoding when the best quality fits");
const tight = await encodeBestUnderTarget({ ...options, targetBytes: 100000 });
assert.ok(tight.blob.size <= 100000 && tight.blob.size > 99000);
assert.equal(draws, 2, "quality changes should reuse the rendered canvas");
const fixed = await encodeBestUnderTarget({ ...options, targetBytes: 20000 });
assert.equal(fixed.reached, false, "do not silently shrink a fixed-size image to meet the byte limit");
assert.deepEqual([fixed.width, fixed.height], [600, 400]);
const flexible = await encodeBestUnderTarget({ ...options, targetBytes: 20000, allowDownscale: true });
assert.ok(flexible.reached && flexible.width < 600 && flexible.blob.size <= 20000);
delete globalThis.document;

const fallback = { toBlob: done => done(new Blob(["png"], { type: "image/png" })) };
await assert.rejects(makeBlob(fallback, "image/webp"), /encode-failed/, "do not name fallback PNG bytes as WebP");

console.log("Image form policy tests passed: dimensions, quality search, size limits and format validation.");
