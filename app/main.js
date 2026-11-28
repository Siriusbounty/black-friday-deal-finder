// Routing, search, filters, sorting and the theme toggle for the deal finder.
// Routes (hash, so the static site works from any static server):
//   #/                                   the board, with optional filters
//     ?q=… &cat=… &store=… &min=… &sort=…
//   #/deal/<id>                           one deal
// The toolbar writes its state into the hash, so a filtered view is a link you
// can share — and so a screenshot of a filtered view shows the filters working.
// window.__shotReady is false while a page renders and true once it is on screen.

import { deals, categories, stores, CHECKED } from "./data.js";
import { card, dealPage, missing, percentOff, saved, usd, checkedAt } from "./views.js";

const app = document.getElementById("app");

const SORTS = {
  discount: { label: "Biggest discount", fn: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a) },
  saving: { label: "Biggest saving ($)", fn: (a, b) => saved(b) - saved(a) },
  priceAsc: { label: "Lowest price", fn: (a, b) => a.price - b.price },
  priceDesc: { label: "Highest price", fn: (a, b) => b.price - a.price },
  name: { label: "Name A–Z", fn: (a, b) => a.title.localeCompare(b.title) },
};

function readParams() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, query] = hash.split("?");
  const p = new URLSearchParams(query || "");
  return {
    path,
    q: p.get("q") || "",
    cat: p.get("cat") || "",
    store: p.get("store") || "",
    min: Number(p.get("min") || 0),
    sort: SORTS[p.get("sort")] ? p.get("sort") : "discount",
  };
}

function boardHash(state) {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.cat) p.set("cat", state.cat);
  if (state.store) p.set("store", state.store);
  if (state.min) p.set("min", String(state.min));
  if (state.sort !== "discount") p.set("sort", state.sort);
  const query = p.toString();
  return "#/" + (query ? "?" + query : "");
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  return deals
    .filter((d) => (state.cat === "" || d.category === state.cat) && (state.store === "" || d.store === state.store))
    .filter((d) => percentOff(d) >= state.min)
    .filter(
      (d) =>
        q === "" ||
        `${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase().includes(q),
    )
    .sort(SORTS[state.sort].fn);
}

function option(value, label, selected) {
  return `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`;
}

function toolbar(state, total) {
  const maxOff = Math.max(...deals.map(percentOff));
  const totalSaved = deals.reduce((sum, d) => sum + saved(d), 0);
  return `<section class="hero">
  <h1>Black Friday deals, checked by hand.</h1>
  <p class="lede">${deals.length} real deals from ${stores.length} stores, every price read in a source that names the store on 28 Nov 2026 — with an honest verdict on each one.</p>
  <ul class="stats">
    <li><strong>${deals.length}</strong> deals</li>
    <li><strong>${stores.length}</strong> stores</li>
    <li><strong>up to ${maxOff}% off</strong></li>
    <li><strong>${usd(Math.round(totalSaved))}</strong> total savings</li>
  </ul>
</section>
<form class="toolbar" id="toolbar">
  <label class="search">Search <input type="search" name="q" value="${state.q.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}" placeholder="Try “airpods”, “LEGO”, “TV”…"></label>
  <label>Category <select name="cat">
    ${option("", "All categories", state.cat)}${categories.map((c) => option(c, c, state.cat)).join("")}
  </select></label>
  <label>Store <select name="store">
    ${option("", "All stores", state.store)}${stores.map((s) => option(s, s, state.store)).join("")}
  </select></label>
  <label>Discount <select name="min">
    ${option("0", "Any discount", String(state.min))}
    ${option("20", "20% off or more", String(state.min))}
    ${option("30", "30% off or more", String(state.min))}
    ${option("40", "40% off or more", String(state.min))}
    ${option("50", "50% off or more", String(state.min))}
  </select></label>
  <label>Sort <select name="sort">
    ${Object.entries(SORTS).map(([k, v]) => option(k, v.label, state.sort)).join("")}
  </select></label>
  <button class="btn" type="submit">Apply</button>
  ${state.q || state.cat || state.store || state.min || state.sort !== "discount" ? '<a class="btn btn-quiet" href="#/">Clear</a>' : ""}
</form>
<p class="count" id="count">${total} deal${total === 1 ? "" : "s"} · sorted by ${SORTS[state.sort].label.toLowerCase()} · prices checked ${checkedAt(CHECKED)}</p>`;
}

function renderBoard(state) {
  const shown = applyFilters(state);
  document.title = "DealHound — Black Friday 2026 deal finder";
  app.innerHTML =
    toolbar(state, shown.length) +
    `<div class="grid" id="grid">${shown.length ? shown.map(card).join("") : '<p class="empty">No deal matches those filters. <a href="#/">Clear them</a> and try again.</p>'}</div>`;
  const form = document.getElementById("toolbar");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    location.hash = boardHash({
      q: String(data.get("q") || ""),
      cat: String(data.get("cat") || ""),
      store: String(data.get("store") || ""),
      min: Number(data.get("min") || 0),
      sort: String(data.get("sort") || "discount"),
    });
  });
  // Live search: re-render the grid as you type, without losing the toolbar.
  const search = form.querySelector('input[name="q"]');
  search.addEventListener("input", () => {
    const next = { ...state, q: search.value };
    const list = applyFilters(next);
    document.getElementById("grid").innerHTML = list.length
      ? list.map(card).join("")
      : '<p class="empty">No deal matches. <a href="#/">Clear the filters</a> and try again.</p>';
    document.getElementById("count").textContent = `${list.length} deal${list.length === 1 ? "" : "s"} · sorted by ${SORTS[next.sort].label.toLowerCase()} · prices checked ${checkedAt(CHECKED)}`;
  });
}

function render() {
  window.__shotReady = false;
  const state = readParams();
  const match = state.path.match(/^deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | DealHound`;
    app.innerHTML = found ? dealPage(found) : missing();
  } else {
    renderBoard(state);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

const themeButton = document.getElementById("theme-toggle");
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === "dark" ? "☀ Light" : "☾ Dark";
  try {
    localStorage.setItem("dealhound-theme", theme);
  } catch {
    /* private mode: theme just doesn't persist */
  }
}
let storedTheme = "light";
try {
  storedTheme = localStorage.getItem("dealhound-theme") || "light";
} catch {
  /* ignore */
}
applyTheme(storedTheme === "dark" ? "dark" : "light");
themeButton.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

window.addEventListener("hashchange", render);
render();
