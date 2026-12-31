(function () {
  "use strict";

  const host = document.getElementById("ad-choices");
  const config = window.FreePDFMonetization;
  if (!host || !config || location.origin !== config.origin || window.top !== window ||
      document.querySelector('input[type="file"]')) return;

  const preferenceKey = "freepdf:display-ads:v1";
  const choices = host.querySelector("details");
  const status = host.querySelector('[role="status"]');
  const slot = host.querySelector(".display-slot");
  let allowed = false;
  let frame;
  let timeout;
  let observer;

  function removeAd() {
    observer?.disconnect();
    clearTimeout(timeout);
    frame?.remove();
    frame = null;
    slot.hidden = true;
  }

  function showAd() {
    if (!allowed || frame) return;
    observer?.disconnect();
    const wide = host.clientWidth >= 728;
    const unit = wide
      ? `<script>var atOptions = {key:"${config.bannerKey}",format:"iframe",width:728,height:90,params:{}};</script>
         <script src="https://www.highrevenueformat.com/${config.bannerKey}/invoke.js"></script>`
      : `<div id="container-${config.nativeKey}"></div>
         <script async data-cfasync="false" src="https://pl30806640.profitableratecpmnetwork.com/${config.nativeKey}/invoke.js"></script>`;

    frame = document.createElement("iframe");
    frame.title = "Advertisement";
    frame.width = wide ? "728" : "100%";
    frame.height = "90";
    frame.sandbox = "allow-scripts allow-popups";
    frame.referrerPolicy = "strict-origin";
    // The provider runs in an opaque origin. Only accept sizing from this frame,
    // not a load event for an empty document or a message from another window.
    frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
      <style>body{margin:0;display:flow-root}iframe{border:0;display:block}</style></head><body>
      <script>
        const notify = height => parent.postMessage({displayHeight:height}, "${config.origin}");
        addEventListener("error", e => { if (e.target.tagName === "SCRIPT") notify(0); }, true);
        new ResizeObserver(() => {
          const creative = document.querySelector("iframe, img, video, a[href]");
          if (creative && creative.offsetHeight > 0) notify(document.body.offsetHeight);
        }).observe(document.body);
      </script>${unit}</body></html>`;
    slot.hidden = false;
    slot.appendChild(frame);
    timeout = setTimeout(removeAd, 8000);
  }

  window.addEventListener("message", function (event) {
    if (!frame || event.source !== frame.contentWindow || !Number.isInteger(event.data?.displayHeight)) return;
    const height = event.data.displayHeight;
    if (height <= 0 || height > 600) return removeAd();
    clearTimeout(timeout);
    frame.height = String(height);
  });
  window.addEventListener("resize", function () {
    if (frame?.width === "728" && host.clientWidth < 728) removeAd();
  });

  function applyChoice(value, editing) {
    const wasAllowed = allowed;
    allowed = value === "allow";
    choices.open = editing || (!allowed && value !== "deny");
    host.querySelector("[data-ad-state]").textContent = allowed ? "On" : "Off";
    host.querySelector('[data-choice="deny"]').textContent = allowed ? "Turn off ads" : "No thanks";
    if (!allowed || editing) return removeAd();
    if (wasAllowed && frame) return;
    if ("IntersectionObserver" in window) {
      observer?.disconnect();
      observer = new IntersectionObserver(function (entries) {
        if (entries.some((entry) => entry.isIntersecting)) showAd();
      });
      observer.observe(host);
    } else {
      showAd();
    }
  }

  function storageError(error) {
    if (!(error instanceof DOMException)) throw error;
    applyChoice("deny", false);
    status.textContent = "Storage unavailable. Ads are off for this page. Clear site data to remove any earlier preference.";
  }

  function restore() {
    try {
      applyChoice(localStorage.getItem(preferenceKey), location.hash === "#ad-choices");
    } catch (error) {
      storageError(error);
    }
  }

  host.addEventListener("click", function (event) {
    const button = event.target.closest("[data-choice]");
    if (!button) return;
    const value = button.dataset.choice;
    try {
      localStorage.setItem(preferenceKey, value);
    } catch (error) {
      storageError(error);
      return;
    }
    status.textContent = "";
    applyChoice(value, false);
    choices.querySelector("summary").focus({ preventScroll: true });
  });
  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === preferenceKey) restore();
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) restore();
  });
  host.hidden = false;
  restore();
}());
