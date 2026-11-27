// Rendering for TRUE FRIDAY: the deal grid, the cards, the detail page, and
// the search / sort / filter controls. The site is a hash-routed single
// page: #/ is the list, #/deal/<id> is one deal. A ?shot= parameter stages
// one fixed view for screenshots (cover, filter, detail, phone).

import { deals } from "./deals.js";
import { discountPct, savedAmount, formatUsd, verdictLabel, VERDICT_RANK, checkedWib } from "./verdict.js";

const app = document.getElementById("app");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const realOnlyBox = document.getElementById("real-only");
const counter = document.getElementById("counter");

const state = { query: "", sort: "best", category: "All", store: "All", minOff: 0, realOnly: false };

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// Two initials for the category tile, from the product's own words.
function initials(title) {
  const words = title.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean);
  return (words[0].slice(0, 1) + (words[1] ? words[1].slice(0, 1) : words[0].slice(1, 2))).toUpperCase();
}

function tileClass(category) {
  return "tile tile-" + category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

// One deal card: product, store, sale price, usual price, discount,
// verdict, check time, source, evidence, store link. Everything a shopper
// needs to judge the deal is on the card itself.
function cardHtml(d) {
  const pct = discountPct(d);
  const saved = savedAmount(d);
  return `<article class="card${d.verdict === "skip" ? " skip" : ""}">
  <div class="${tileClass(d.category)}" aria-hidden="true">${escapeHtml(initials(d.title))}</div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escapeHtml(d.title)}</a></h3>
  <p class="badges"><span class="store-badge">${escapeHtml(d.store)}</span><span class="cat-badge">${escapeHtml(d.category)}</span></p>
  <p class="price-row"><span class="sale">${formatUsd(d.price)}</span><span class="was"><s>${formatUsd(d.was)}</s></span><span class="off-badge">-${pct}%</span><span class="saved">${formatUsd(saved)} saved</span></p>
  <p><span class="verdict verdict-${d.verdict}">${verdictLabel(d.verdict)}</span></p>
  <p class="checked-line">Checked ${checkedWib(d.checked)} &middot; Source: ${escapeHtml(d.source)}</p>
  <p class="evidence">${escapeHtml(d.evidence)}</p>
  <p class="card-actions"><a class="store-link" href="${escapeHtml(d.url)}" rel="noopener" target="_blank">View at ${escapeHtml(d.store)} &rarr;</a><a class="detail-link" href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
</article>`;
}

function gridHtml(shown) {
  if (shown.length === 0) return '<p class="empty">No deal matches. Clear a filter or try another search.</p>';
  return `<div class="grid">${shown.map(cardHtml).join("")}</div>`;
}

// The filter chips for categories and stores, built from the deals on the
// board so a chip never names a category with no deals in it.
function buildChips() {
  const categories = ["All", ...new Set(deals.map((d) => d.category))];
  const stores = ["All", ...new Set(deals.map((d) => d.store))];
  document.getElementById("category-chips").innerHTML = categories
    .map((c) => `<button type="button" data-category="${escapeHtml(c)}" class="chip${c === "All" ? " active" : ""}">${escapeHtml(c)}</button>`)
    .join("");
  document.getElementById("store-chips").innerHTML = stores
    .map((s) => `<button type="button" data-store="${escapeHtml(s)}" class="chip${s === "All" ? " active" : ""}">${escapeHtml(s)}</button>`)
    .join("");
}

// The cross-store table on a detail page: the same product elsewhere, with
// the cheapest row named. Only shown where a second store was verified.
function compareHtml(d) {
  if (!d.compare || d.compare.length === 0) return "";
  const rows = [{ store: d.store, price: d.price }, ...d.compare];
  const cheapest = Math.min(...rows.map((r) => r.price));
  const body = rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.store)}</td><td>${formatUsd(r.price)}</td><td>${r.price === cheapest ? '<span class="winner">Cheapest</span>' : ""}</td></tr>`,
    )
    .join("");
  return `<h2>Same product at other stores</h2><table class="compare"><tr><th>Store</th><th>Price</th><th></th></tr>${body}</table>`;
}

// One deal on its own page: every card field, plus why it is (or is not)
// a real deal, its price history where one was tracked, and the comparison.
function detailHtml(d) {
  const pct = discountPct(d);
  const saved = savedAmount(d);
  return `<article class="detail">
  <p><a class="back-link" href="#/">&larr; All deals</a></p>
  <h1>${escapeHtml(d.title)}</h1>
  <p class="badges"><span class="store-badge">${escapeHtml(d.store)}</span><span class="cat-badge">${escapeHtml(d.category)}</span></p>
  <p class="price-row"><span class="sale">${formatUsd(d.price)}</span><span class="was"><s>${formatUsd(d.was)}</s></span><span class="off-badge">-${pct}%</span><span class="saved">${formatUsd(saved)} saved</span></p>
  <p><span class="verdict verdict-${d.verdict}">${verdictLabel(d.verdict)}</span></p>
  <p class="checked-line">Checked ${checkedWib(d.checked)} &middot; Source: ${escapeHtml(d.source)}</p>
  <h2>Why this is ${d.verdict === "skip" ? "not" : "really"} a deal</h2>
  <p>${escapeHtml(d.evidence)}</p>
  <h2>Price history</h2>
  <p>${d.history ? escapeHtml(d.history) : "No earlier low found in our checks."}</p>
  ${compareHtml(d)}
  <p><a class="store-link" href="${escapeHtml(d.url)}" rel="noopener" target="_blank">View at ${escapeHtml(d.store)} &rarr;</a></p>
</article>`;
}

function missingHtml() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}

// The deals that survive the current search, filters and sort.
function visibleDeals() {
  const q = state.query.trim().toLowerCase();
  let shown = deals.filter((d) => {
    if (q !== "" && `${d.title} ${d.store} ${d.category}`.toLowerCase().indexOf(q) === -1) return false;
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (discountPct(d) < state.minOff) return false;
    if (state.realOnly && d.verdict === "skip") return false;
    return true;
  });
  if (state.sort === "pct") shown.sort((a, b) => discountPct(b) - discountPct(a));
  else if (state.sort === "saved") shown.sort((a, b) => savedAmount(b) - savedAmount(a));
  else if (state.sort === "price") shown.sort((a, b) => a.price - b.price);
  else
    shown.sort(
      (a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || discountPct(b) - discountPct(a) || savedAmount(b) - savedAmount(a),
    );
  return shown;
}

function markActive(containerId, attr, value) {
  document.querySelectorAll(`#${containerId} .chip`).forEach((chip) => {
    chip.classList.toggle("active", chip.getAttribute(attr) === value);
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  // On a detail page the list controls are hidden, so the evidence, price
  // history and cross-store comparison all fit in one viewport.
  document.body.classList.toggle("detail-view", !!match);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | TRUE FRIDAY`;
    app.innerHTML = found ? detailHtml(found) : missingHtml();
  } else {
    document.title = "TRUE FRIDAY — Real Black Friday deals, checked today";
    const shown = visibleDeals();
    app.innerHTML = gridHtml(shown);
    counter.textContent = `Showing ${shown.length} of ${deals.length} deals`;
  }
  window.scrollTo(0, 0);
  requestAnimationFrame(() => {
    window.__shotReady = true;
  });
}

// A fixed view for screenshots: ?shot=cover is the plain board, ?shot=filter
// shows the Audio filter working, ?shot=detail opens the AirPods Pro 3
// page, ?shot=phone is the plain board at phone width (set by the shot
// script, not by this parameter).
function applyShot() {
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot === "filter") {
    state.category = "Audio";
    markActive("category-chips", "data-category", "Audio");
  } else if (shot === "detail") {
    location.hash = "#/deal/airpods-pro-3";
  }
}

export function start() {
  buildChips();
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    render();
  });
  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    render();
  });
  realOnlyBox.addEventListener("change", () => {
    state.realOnly = realOnlyBox.checked;
    render();
  });
  document.getElementById("category-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.getAttribute("data-category");
    markActive("category-chips", "data-category", state.category);
    render();
  });
  document.getElementById("store-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-store]");
    if (!chip) return;
    state.store = chip.getAttribute("data-store");
    markActive("store-chips", "data-store", state.store);
    render();
  });
  document.getElementById("discount-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-min-off]");
    if (!chip) return;
    state.minOff = Number(chip.getAttribute("data-min-off"));
    markActive("discount-chips", "data-min-off", chip.getAttribute("data-min-off"));
    render();
  });
  window.addEventListener("hashchange", render);
  applyShot();
  render();
}
