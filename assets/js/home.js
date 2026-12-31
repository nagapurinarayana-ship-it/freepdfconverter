(function () {
  "use strict";

  const search = document.getElementById("tool-search");
  const clear = document.getElementById("clear-search");
  const count = document.getElementById("tool-count");
  const empty = document.getElementById("no-matches");
  const filters = document.querySelectorAll("[data-tool-filter]");
  const cards = Array.from(document.querySelectorAll("#tool-grid .tool-card"), function (link) {
    return { link, category: link.dataset.category, terms: normalize(link.querySelector("h2").textContent + " " + link.querySelector("p").textContent + " " + link.dataset.keywords) };
  });
  let category = "all";

  function normalize(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/(\d) (kb|mb)\b/g, "$1$2");
  }

  function filter() {
    const query = normalize(search.value);
    // Preserve the direction of a conversion, e.g. Word to PDF vs. PDF to Word.
    const words = /\bto\b/.test(query) ? [query] : query.split(" ");
    const results = { all: 0, pdf: 0, convert: 0, images: 0 };
    cards.forEach(function (card) {
      const match = words.every((word) => card.terms.includes(word));
      if (match) {
        results.all++;
        results[card.category]++;
      }
      card.link.hidden = !match || (category !== "all" && category !== card.category);
    });
    filters.forEach(function (button) {
      const key = button.dataset.toolFilter;
      button.setAttribute("aria-pressed", String(key === category));
      button.querySelector("span").textContent = results[key];
    });
    clear.hidden = !search.value;
    const total = results[category];
    empty.hidden = total !== 0;
    count.textContent = total + (total === 1 ? " tool" : " tools") + (query ? " found" : " available");
    count.classList.toggle("visually-hidden", !query || !total);
  }

  function clearSearch() {
    search.value = "";
    filter();
    search.focus();
  }

  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      category = button.dataset.toolFilter;
      filter();
    });
  });
  clear.addEventListener("click", clearSearch);
  search.addEventListener("input", filter);
  document.getElementById("reset-tools").addEventListener("click", function () {
    category = "all";
    clearSearch();
  });
  document.querySelectorAll('a[href="#tools"], a[href="/#tools"]').forEach(function (link) {
    link.addEventListener("click", function () {
      category = "all";
      search.value = "";
      filter();
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === "/" && event.target !== search) {
      event.preventDefault();
      search.focus();
    } else if (event.target === search && event.key === "Escape") {
      event.preventDefault();
      clearSearch();
    } else if (event.target === search && event.key === "ArrowDown") {
      const first = cards.find((card) => !card.link.hidden);
      if (first) {
        event.preventDefault();
        first.link.focus();
      }
    }
  });
  window.addEventListener("pageshow", filter);
  filter();
}());
