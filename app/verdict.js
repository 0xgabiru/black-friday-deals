// Verdict and price math for TRUE FRIDAY. Every number shown on a card is
// computed here from the deal's own price and usual price, so the discount
// on screen always matches the two prices.

// How much cheaper the sale price is, as a whole percent.
export function discountPct(deal) {
  if (!deal.was || deal.was <= 0) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

// Dollars saved against the usual price, rounded to whole dollars.
export function savedAmount(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

// A price as shoppers read it: $149, $1,399.99, $19.99.
export function formatUsd(n) {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

// The verdict badge: its words and its CSS class. Rank orders verdicts for
// the "Best deal first" sort: a true low beats a strong cut, which beats a
// fair one; a skip always sorts last.
export const VERDICT_RANK = { "all-time-low": 0, strong: 1, fair: 2, skip: 3 };

export function verdictLabel(verdict) {
  if (verdict === "all-time-low") return "ALL-TIME LOW";
  if (verdict === "strong") return "STRONG DEAL";
  if (verdict === "fair") return "FAIR DEAL";
  return "SKIP — NOT A DEAL";
}

// When the deal was checked, in WIB, as the site shows it.
export function checkedWib(iso) {
  const d = new Date(iso);
  const day = d.getUTCDate();
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
  const year = d.getUTCFullYear();
  let h = d.getUTCHours() + 7;
  if (h >= 24) h -= 24;
  const hh = String(h).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hh}:${mm} WIB`;
}
