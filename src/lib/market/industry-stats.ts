import "server-only";
// Sector / industry statistics for the "Ngành nghề" page. Real (snapshot) inputs: today's change,
// breadth, turnover, volume vs 20-session average. Illustrative inputs: anything from price
// history (1W–1Y change, 3-month line) and fundamentals (market cap, P/E, P/B, ROE).
import { getSnapshot } from "./mock";
import { getScreenerRows } from "./index";
import type { Bar, Industry, ScreenerRow, Sector } from "./types";

export type Level = "sector" | "industry";

export type StatRow = {
  key: string; // sector / industry key, or stock symbol
  count: number;
  today: number;
  w1: number;
  m1: number;
  m3: number;
  y1: number;
  up: number;
  flat: number;
  down: number;
  spark: number[];
  leader: { symbol: string; changePct: number } | null;
  turnover: number; // VND
  share: number; // % of tracked turnover
  vsAvg20: number; // volume / 20-session average volume
  inflow: { up: number; flat: number; down: number }; // share of turnover, 0–1
  marketCap: number;
  capShare: number;
  pe: number | null;
  pb: number | null;
  roe: number | null;
};

export type StatGroup = StatRow & { stocks: StatRow[] };

const SPARK = 63;

const change = (bars: Bar[], back: number) => {
  const n = bars.length;
  const past = bars[Math.max(0, n - 1 - back)].close;
  return (bars[n - 1].close / past - 1) * 100;
};

function aggregate(key: string, rows: ScreenerRow[], bars: Map<string, Bar[]>, totals: { turnover: number; cap: number }): StatRow {
  const turnover = rows.reduce((s, r) => s + r.value, 0);
  const cap = rows.reduce((s, r) => s + r.marketCap, 0);
  const weight = (r: ScreenerRow) => (turnover ? r.value / turnover : 1 / rows.length);
  const mean = (f: (r: ScreenerRow) => number) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
  const series = rows.map((r) => bars.get(r.symbol)!);

  // Group line: average of members' closes, each normalised to the start of the window.
  const spark = Array.from({ length: SPARK }, (_, i) =>
    series.reduce((s, b) => s + b[b.length - SPARK + i].close / b[b.length - SPARK].close, 0) / series.length
  );

  const byDir = (pred: (r: ScreenerRow) => boolean) => rows.filter(pred).reduce((s, r) => s + r.value, 0) / (turnover || 1);
  const volume = rows.reduce((s, r) => s + r.volume, 0);
  const avgVolume = rows.reduce((s, r) => s + (r.volumeRatio > 0 ? r.volume / r.volumeRatio : 0), 0);

  // Earnings and book value implied by each member's P/E and P/B, summed for the group ratios.
  const earning = rows.reduce((s, r) => s + (r.pe && r.pe > 0 ? r.marketCap / r.pe : 0), 0);
  const book = rows.reduce((s, r) => s + (r.pb > 0 ? r.marketCap / r.pb : 0), 0);

  const leader = [...rows].sort((a, b) => Math.abs(b.changePct * b.value) - Math.abs(a.changePct * a.value))[0];

  return {
    key,
    count: rows.length,
    today: rows.reduce((s, r) => s + r.changePct * weight(r), 0),
    w1: mean((r) => change(bars.get(r.symbol)!, 5)),
    m1: mean((r) => change(bars.get(r.symbol)!, 21)),
    m3: mean((r) => change(bars.get(r.symbol)!, 63)),
    y1: mean((r) => change(bars.get(r.symbol)!, 250)),
    up: rows.filter((r) => r.changePct > 0).length,
    flat: rows.filter((r) => r.changePct === 0).length,
    down: rows.filter((r) => r.changePct < 0).length,
    spark,
    leader: leader ? { symbol: leader.symbol, changePct: leader.changePct } : null,
    turnover,
    share: totals.turnover ? (turnover / totals.turnover) * 100 : 0,
    vsAvg20: avgVolume ? volume / avgVolume : 1,
    inflow: { up: byDir((r) => r.changePct > 0), flat: byDir((r) => r.changePct === 0), down: byDir((r) => r.changePct < 0) },
    marketCap: cap,
    capShare: totals.cap ? (cap / totals.cap) * 100 : 0,
    pe: earning > 0 ? cap / earning : null,
    pb: book > 0 ? cap / book : null,
    roe: book > 0 ? (earning / book) * 100 : null,
  };
}

export function getIndustryStats(level: Level): StatGroup[] {
  const { bars } = getSnapshot();
  const rows = getScreenerRows();
  const totals = { turnover: rows.reduce((s, r) => s + r.value, 0), cap: rows.reduce((s, r) => s + r.marketCap, 0) };
  const groups = new Map<Sector | Industry, ScreenerRow[]>();
  for (const r of rows) {
    const k = level === "sector" ? r.sector : r.industry;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups.entries()]
    .map(([key, members]) => ({
      ...aggregate(key, members, bars, totals),
      stocks: members.map((m) => aggregate(m.symbol, [m], bars, totals)).sort((a, b) => b.turnover - a.turnover),
    }))
    .sort((a, b) => b.turnover - a.turnover);
}
