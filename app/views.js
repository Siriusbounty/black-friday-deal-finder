// HTML for each page of the deal finder, built from the deal data in data.js.
// Every value is escaped before it goes into the page. Prices are shown exactly
// as checked: sale price, usual price, the discount computed from the two, and
// the cash saved — so the numbers always add up.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const usd = (n) =>
  `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => d.was - d.price;
export const checkedAt = (iso) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

const VERDICT_CLASS = {
  "New low": "verdict-new",
  "Huge saving": "verdict-huge",
  "Strong deal": "verdict-strong",
  "Good deal": "verdict-good",
  "Routine sale": "verdict-routine",
};

export function verdictPill(d) {
  return `<span class="verdict ${VERDICT_CLASS[d.verdict] || ""}">${escape(d.verdict)}</span>`;
}

export function card(d) {
  return `<article class="card">
  <div class="card-top"><span class="off">${percentOff(d)}% off</span>${verdictPill(d)}</div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="meta"><span class="store">${escape(d.store)}</span> · <span>${escape(d.category)}</span></p>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="save">save ${usd(saved(d))}</span></p>
  <p class="checked">Checked ${checkedAt(d.checked)}</p>
  <div class="card-actions">
    <a class="btn" href="#/deal/${encodeURIComponent(d.id)}">View deal</a>
    <a class="btn btn-store" href="${escape(d.url)}" rel="noopener" target="_blank">At ${escape(d.store)} ↗</a>
  </div>
</article>`;
}

export function compareRows(d) {
  const rows = [{ store: d.store, price: d.price, here: true }, ...(d.alsoAt || [])]
    .slice()
    .sort((a, b) => a.price - b.price);
  return rows
    .map((r) => {
      const diff = r.price - d.price;
      const diffText = r.here ? "—" : diff > 0 ? `${usd(diff)} more` : diff < 0 ? `${usd(-diff)} less` : "same price";
      return `<tr${r.here ? ' class="here"' : ""}><td>${escape(r.store)}${r.here ? " (this deal)" : ""}</td><td>${usd(r.price)}</td><td>${diffText}</td></tr>`;
    })
    .join("");
}

export function dealPage(d) {
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><span class="off big">${percentOff(d)}% off</span>${verdictPill(d)}</div>
  <h1>${escape(d.title)}</h1>
  <p class="meta"><span class="store">${escape(d.store)}</span> · <span>${escape(d.category)}</span></p>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="save">you save ${usd(saved(d))}</span></p>
  <div class="verdict-box">
    <h2>Is it really a deal? ${escape(d.verdict)}</h2>
    <p>${escape(d.note)}</p>
  </div>
  ${
    d.alsoAt && d.alsoAt.length
      ? `<h2>Same product, other stores</h2>
  <table class="compare">
    <thead><tr><th>Store</th><th>Price</th><th>Difference</th></tr></thead>
    <tbody>${compareRows(d)}</tbody>
  </table>
  <p class="fine">Prices are the ones checked for this board; other stores may have changed theirs since.</p>`
      : ""
  }
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off — save ${usd(saved(d))}</dd>
    <dt>Price checked</dt><dd>${checkedAt(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="btn btn-store big" href="${escape(d.url)}" rel="noopener" target="_blank">Find it at ${escape(d.store)} ↗</a></p>
  <p class="fine">Prices can change or sell out. This page shows the price as checked above; the store's page is the final word.</p>
</article>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
