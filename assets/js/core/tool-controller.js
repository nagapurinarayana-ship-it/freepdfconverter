/**
 * Shared browser tool lifecycle.
 *
 * DOM wiring, file validation, busy state, progress and status are centralized.
 * Individual tools only implement business-specific selection/process logic.
 */
export class ToolController {
  constructor(options) {
    this.options = options;
    this.state = Object.assign({}, options.initialState || {});
    this.file = null;
    this.files = [];
    this.ready = false;
    this.busy = false;

    this.el = {};
    for (const [name, selector] of Object.entries(options.selectors || {})) {
      this.el[name] = document.querySelector(selector);
      if (!this.el[name]) throw new Error("Missing required tool element: " + selector);
    }
  }

  get multiple() {
    return this.options.multiple === true;
  }

  mount() {
    this.bindDropZone();
    this.el.action.addEventListener("click", () => this.run());
    this.el.clear.addEventListener("click", () => this.reset());
    this.reset();
  }

  bindDropZone() {
    // Keep all ToolController-based tools on the same shared picker contract
    // as the proven Image → PDF tool. The shared picker owns native input
    // quirks; ToolController only consumes the resulting File objects.
    if (typeof window.FreePDF?.bindDropZone === "function") {
      window.FreePDF.bindDropZone(
        this.el.zone,
        this.el.input,
        (files) => this.select(files)
      );
      return;
    }

    // Defensive fallback if common.js has not initialized yet.
    const zone = this.el.zone;
    const input = this.el.input;
    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.select(event.dataTransfer?.files || []);
    });
    input.addEventListener("change", () => {
      const files = Array.from(input.files || []);
      if (files.length) this.select(files);
    });
  }

  async select(collection) {
    if (this.busy) return;

    const candidates = this.multiple
      ? Array.from(collection || [])
      : Array.from(collection || []).slice(0, 1);

    if (!candidates.length) return;

    const invalid = candidates
      .map((file) => ({ file, error: this.validateFile(file) }))
      .find((entry) => entry.error);

    if (invalid) {
      this.setStatus(invalid.error, "error");
      this.updateAvailability();
      return;
    }

    if (this.multiple && this.options.maxFiles && candidates.length > this.options.maxFiles) {
      this.setStatus(
        this.options.maxFilesMessage || ("Choose no more than " + this.options.maxFiles + " files."),
        "error"
      );
      return;
    }

    if (this.multiple && this.options.maxTotalFileBytes) {
      const totalBytes = candidates.reduce((sum, file) => sum + file.size, 0);
      if (totalBytes > this.options.maxTotalFileBytes) {
        this.setStatus(
          this.options.maxTotalFileMessage || "The selected batch is too large for browser memory.",
          "error"
        );
        return;
      }
    }

    try {
      this.busy = true;
      this.file = candidates[0] || null;
      this.files = candidates;
      this.ready = false;
      this.updateAvailability();
      this.el.outputPreview?.replaceChildren();
      this.setProgress(0);

      if (this.multiple) {
        await (this.options.onFilesSelected?.(this.context()) ?? this.options.onFileSelected?.(this.context()));
      } else {
        await this.options.onFileSelected?.(this.context());
      }

      this.ready = true;
      this.setStatus(
        this.options.readyMessage ||
          (this.multiple
            ? candidates.length + " file" + (candidates.length === 1 ? "" : "s") + " ready to process."
            : "Ready to process."),
        "success"
      );
    } catch (error) {
      this.file = null;
      this.files = [];
      this.ready = false;
      this.options.onReset?.(this.context());
      this.setStatus(
        this.options.readErrorMessage || "The selected file could not be read in your browser.",
        "error"
      );
      console.error("FreePDF file selection failed:", error);
    } finally {
      this.busy = false;
      this.updateAvailability();
      this.updateFileSummary();
    }
  }

  validateFile(file) {
    const isFileLike = file && typeof file.name === "string" && Number.isFinite(Number(file.size));
    if (!isFileLike) return "Choose a supported file.";
    if (this.options.accept && !this.options.accept(file)) {
      return this.options.invalidTypeMessage || "Choose a supported file.";
    }
    if (this.options.maxFileBytes && file.size > this.options.maxFileBytes) {
      return this.options.maxFileMessage || "The selected file is too large.";
    }
    return "";
  }

  async run() {
    if (this.busy || !this.ready || (!this.multiple && !this.file) || (this.multiple && !this.files.length)) return;

    this.setProgress(0);
    this.el.outputPreview?.replaceChildren();
    this.el.resultList?.replaceChildren();
    if (this.el.outputSummary) this.el.outputSummary.textContent = "Not processed yet";

    const invalid = Object.values(this.el).find(field => field.type === "number" && !field.reportValidity());
    if (invalid) {
      const label = invalid.getAttribute("aria-label") || invalid.labels[0]?.textContent.trim();
      this.setStatus(label ? label + ": " + invalid.validationMessage : invalid.validationMessage, "error");
      return;
    }

    this.busy = true;
    this.updateAvailability();
    try {
      await this.options.onProcess(this.context());
    } catch (error) {
      this.setProgress(0);
      this.el.outputPreview?.replaceChildren();
      if (error?.message === "dimensions-too-large") {
        this.setStatus("Choose output dimensions of 6,000 pixels or less per side.", "error");
      } else if (this.options.onError) {
        this.options.onError(error, this.context());
      } else {
        this.setStatus(
          this.options.processErrorMessage || "The file could not be processed in your browser.",
          "error"
        );
      }
    } finally {
      this.busy = false;
      this.updateAvailability();
    }
  }

  reset() {
    if (this.busy) return;
    this.file = null;
    this.files = [];
    this.ready = false;
    this.el.input.value = "";
    this.setProgress(0);
    this.options.onReset?.(this.context());
    this.state = Object.assign({}, this.options.initialState || {});
    this.setStatus(this.options.initialMessage || "Choose a file to begin.", "info");
    this.updateAvailability();
    this.updateFileSummary();
  }

  context() {
    return {
      file: this.file,
      files: this.files,
      state: this.state,
      el: this.el,
      busy: this.busy,
      setStatus: (message, type) => this.setStatus(message, type),
      setProgress: (value) => this.setProgress(value),
      formatBytes: window.FreePDF.formatBytes,
      safeBaseName: window.FreePDF.safeBaseName,
      downloadBlob: window.FreePDF.downloadBlob
    };
  }

  setStatus(message, type = "info") {
    window.FreePDF.setStatus(this.el.status, message, type);
  }

  setProgress(value) {
    window.FreePDF.setProgress(this.el.progress, value);
  }

  updateAvailability() {
    this.el.input.disabled = this.busy;
    this.el.action.disabled = this.busy || !this.ready;
    this.el.clear.disabled = this.busy || (!this.file && !this.files.length);
  }

  updateFileSummary() {
    const totalBytes = window.FreePDF.totalSize(this.files);
    if (this.el.originalSize) this.el.originalSize.textContent = this.files.length ? window.FreePDF.formatBytes(totalBytes) : "—";
    if (!this.el.summary) return;

    if (!this.multiple) {
      this.el.summary.textContent = this.file
        ? this.file.name + " · " + window.FreePDF.formatBytes(this.file.size)
        : this.options.emptySummary || "No file selected";
      return;
    }

    if (!this.files.length) {
      this.el.summary.textContent = this.options.emptySummary || "No files selected";
      this.el.summary.removeAttribute("title");
      return;
    }

    const visibleNames = this.files.slice(0, 3).map((file) => file.name);
    const extraCount = this.files.length - visibleNames.length;
    const nameText = visibleNames.join(" · ") + (extraCount > 0 ? " · +" + extraCount + " more" : "");
    this.el.summary.textContent =
      nameText + " · " + window.FreePDF.formatBytes(totalBytes);
    this.el.summary.title = this.files.map((file) => file.name).join("\n");
  }
}
