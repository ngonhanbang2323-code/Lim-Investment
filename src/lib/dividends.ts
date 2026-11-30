// Dividend event calendar, captured into data/dividend-events.json.
// Update rules (see the "Claude Stock Dividend" project): events from Vietstock's event calendar,
// every date/ratio/amount cross-checked against cotuc.vn, prices from sstock.vn with their data
// session, never estimated; anything the sources don't publish stays null ("資料暫無").
import raw from "../../data/dividend-events.json";

export type DividendType = "cash" | "stock" | "bonus" | "rights";
export type DividendExchange = "HOSE" | "HNX" | "UPCOM";

export type DividendEvent = {
  symbol: string;
  exchange: DividendExchange;
  type: DividendType;
  exDate: string;
  recordDate: string | null;
  payDate: string | null;
  cash: number | null; // VND per share
  ratio: string | null; // e.g. "100:10"
  issuePrice: number | null; // VND per share, rights issues
  year: number | null;
  batch: number | null;
  verified: boolean; // matched on cotuc.vn
  price: number | null; // VND, from sstock.vn
  priceSession: string | null;
};

const data = raw as unknown as { lookedUpAt: string; events: DividendEvent[] };

export const dividendLookedUpAt = data.lookedUpAt;

export function listDividendEvents() {
  return [...data.events].sort((a, b) => a.exDate.localeCompare(b.exDate) || a.symbol.localeCompare(b.symbol));
}

/** Cash yield on the recorded price; null when either side is missing. */
export function dividendYield(e: DividendEvent) {
  return e.type === "cash" && e.cash != null && e.price ? (e.cash / e.price) * 100 : null;
}

/** Monday of the ISO week containing the date (YYYY-MM-DD). */
export function weekStart(day: string) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
