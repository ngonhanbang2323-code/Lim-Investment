"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n-config";
import type { Dictionary } from "@/dictionaries/vi";
import type { Level, StatGroup, StatRow } from "@/lib/market/industry-stats";
import { fmtNumber, fmtPct, interpolate } from "@/lib/format";
import { Sparkline } from "./sparkline";
import { ArrowUpDown, ChevronRight } from "./icons";

export type Tab = "moves" | "flow" | "valuation";
type T = Dictionary["industryStats"];
type ColKey = keyof T["cols"];
type Col = { key: ColKey; sort?: (r: StatRow) => number; illustrative?: boolean; render: (r: StatRow, isStock: boolean) => React.ReactNode; className?: string };

/** Background tint scaled by the size of a % move, like a heat cell. */
function tint(v: number) {
  const a = Math.min(55, 8 + Math.abs(v) * 7);
  const tone = v > 0 ? "--tone-up" : v < 0 ? "--tone-down" : "--tone-ref";
  return { background: `color-mix(in srgb, var(${tone}) ${a}%, transparent)` };
}

function SegButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="min-h-10 cursor-pointer whitespace-nowrap rounded-md px-3.5 text-sm font-medium text-ink-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
    >
      {children}
    </button>
  );
}

export function IndustryStats({
  data,
  names,
  lang,
  t,
  initialTab,
  initialLevel,
}: {
  data: Record<Level, StatGroup[]>;
  names: Record<Level, Record<string, string>>;
  lang: Locale;
  t: T;
  initialTab: Tab;
  initialLevel: Level;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [level, setLevel] = useState<Level>(initialLevel);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<{ key: ColKey; dir: 1 | -1 } | null>(null);

  const syncUrl = (nextTab: Tab, nextLevel: Level) =>
    router.replace(`${pathname}?tab=${nextTab}&level=${nextLevel}`, { scroll: false });

  const n = (v: number | null, d = 2) => (v == null || !Number.isFinite(v) ? "—" : fmtNumber(v, lang, d));
  const pctCell = (v: number) => (
    <span className="tabular block rounded px-2 py-1 text-right font-semibold text-ink" style={tint(v)}>
      {fmtPct(v, lang, 2)}
    </span>
  );

  const cols: Record<Tab, Col[]> = {
    moves: [
      { key: "today", sort: (r) => r.today, render: (r) => pctCell(r.today) },
      { key: "w1", sort: (r) => r.w1, illustrative: true, render: (r) => pctCell(r.w1) },
      { key: "m1", sort: (r) => r.m1, illustrative: true, render: (r) => pctCell(r.m1) },
      { key: "m3", sort: (r) => r.m3, illustrative: true, render: (r) => pctCell(r.m3) },
      { key: "y1", sort: (r) => r.y1, illustrative: true, render: (r) => pctCell(r.y1) },
      {
        key: "breadth",
        sort: (r) => (r.count ? r.up / r.count : 0),
        className: "min-w-44",
        render: (r, isStock) =>
          isStock ? null : (
            <span className="flex items-center gap-2">
              <span className="flex h-2 flex-1 overflow-hidden rounded-full" aria-hidden="true">
                <span className="bg-tone-up" style={{ width: `${(r.up / r.count) * 100}%` }} />
                <span className="bg-tone-ref" style={{ width: `${(r.flat / r.count) * 100}%` }} />
                <span className="bg-tone-down" style={{ width: `${(r.down / r.count) * 100}%` }} />
              </span>
              <span className="tabular text-xs font-medium">
                <span className="text-tone-up">{r.up}</span>/<span className="text-tone-down">{r.down}</span>
              </span>
            </span>
          ),
      },
      {
        key: "spark",
        illustrative: true,
        render: (r) => <Sparkline values={r.spark} width={110} height={30} className={r.spark[r.spark.length - 1] >= r.spark[0] ? "text-tone-up" : "text-tone-down"} />,
      },
      {
        key: "leader",
        render: (r, isStock) =>
          isStock || !r.leader ? null : (
            <span className="tabular whitespace-nowrap">
              <Link href={`/${lang}/market/${r.leader.symbol}`} className="font-semibold hover:underline">
                {r.leader.symbol}
              </Link>{" "}
              <span className={r.leader.changePct > 0 ? "text-tone-up" : r.leader.changePct < 0 ? "text-tone-down" : "text-tone-ref"}>
                {fmtPct(r.leader.changePct, lang, 2)}
              </span>
            </span>
          ),
      },
    ],
    flow: [
      { key: "turnover", sort: (r) => r.turnover, render: (r) => <span className="tabular block text-right">{n(r.turnover / 1e9, 1)}</span> },
      { key: "share", sort: (r) => r.share, render: (r) => <span className="tabular block text-right">{fmtPct(r.share, lang, 1, false)}</span> },
      {
        key: "vsAvg",
        sort: (r) => r.vsAvg20,
        className: "min-w-40",
        render: (r) => {
          // Centre line = 1× the 20-session average; the bar grows left (below) or right (above).
          const span = Math.min(1, Math.abs(r.vsAvg20 - 1)) * 50;
          const above = r.vsAvg20 >= 1;
          return (
            <span className="flex items-center gap-2">
              <span className="relative h-2 flex-1 rounded-full bg-line" aria-hidden="true">
                <span className="absolute inset-y-0 left-1/2 w-px bg-ink-muted" />
                <span
                  className={`absolute inset-y-0 ${above ? "bg-tone-up" : "bg-tone-down"}`}
                  style={above ? { left: "50%", width: `${span}%` } : { right: "50%", width: `${span}%` }}
                />
              </span>
              <span className={`tabular w-12 text-right text-xs font-semibold ${above ? "text-tone-up" : "text-tone-down"}`}>{n(r.vsAvg20, 2)}×</span>
            </span>
          );
        },
      },
      {
        key: "inflow",
        sort: (r) => r.inflow.up,
        className: "min-w-44",
        render: (r) => (
          <span className="flex h-2 overflow-hidden rounded-full" aria-label={`${fmtPct(r.inflow.up * 100, lang, 0, false)} / ${fmtPct(r.inflow.down * 100, lang, 0, false)}`}>
            <span className="bg-tone-up" style={{ width: `${r.inflow.up * 100}%` }} />
            <span className="bg-tone-ref" style={{ width: `${r.inflow.flat * 100}%` }} />
            <span className="bg-tone-down" style={{ width: `${r.inflow.down * 100}%` }} />
          </span>
        ),
      },
    ],
    valuation: [
      { key: "cap", sort: (r) => r.marketCap, illustrative: true, render: (r) => <span className="tabular block text-right">{n(r.marketCap / 1e12, 1)}</span> },
      { key: "capShare", sort: (r) => r.capShare, illustrative: true, render: (r) => <span className="tabular block text-right">{fmtPct(r.capShare, lang, 1, false)}</span> },
      { key: "pe", sort: (r) => r.pe ?? Infinity, illustrative: true, render: (r) => <span className="tabular block text-right">{n(r.pe, 1)}</span> },
      { key: "pb", sort: (r) => r.pb ?? Infinity, illustrative: true, render: (r) => <span className="tabular block text-right">{n(r.pb, 2)}</span> },
      { key: "roe", sort: (r) => r.roe ?? -Infinity, illustrative: true, render: (r) => <span className="tabular block text-right">{r.roe == null ? "—" : fmtPct(r.roe, lang, 1, false)}</span> },
    ],
  };
  const columns = cols[tab];

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = data[level].map((g) => {
      if (!q) return { group: g, stocks: g.stocks, forceOpen: false };
      const nameHit = names[level][g.key]?.toLowerCase().includes(q);
      const stocks = g.stocks.filter((s) => s.key.toLowerCase().startsWith(q));
      if (nameHit) return { group: g, stocks: g.stocks, forceOpen: false };
      return stocks.length ? { group: g, stocks, forceOpen: true } : null;
    }).filter((x): x is { group: StatGroup; stocks: StatRow[]; forceOpen: boolean } => x !== null);
    const col = sort && columns.find((c) => c.key === sort.key);
    if (col?.sort) {
      const f = col.sort;
      const by = (a: StatRow, b: StatRow) => (f(a) - f(b)) * sort!.dir;
      list = [...list].sort((a, b) => by(a.group, b.group)).map((x) => ({ ...x, stocks: [...x.stocks].sort(by) }));
    }
    return list;
  }, [data, level, names, query, sort, columns]);

  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const hasIllustrative = columns.some((c) => c.illustrative);
  const cell = "px-2 py-2 align-middle";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t.levels.sector + " / " + t.levels.industry} className="flex rounded-lg bg-paper p-1 ring-1 ring-line">
          {(["sector", "industry"] as const).map((l) => (
            <SegButton
              key={l}
              active={level === l}
              onClick={() => {
                setLevel(l);
                setOpen(new Set());
                syncUrl(tab, l);
              }}
            >
              <span title={t.levelHints[l]}>{t.levels[l]}</span>
            </SegButton>
          ))}
        </div>
        <div role="tablist" className="flex rounded-lg bg-paper p-1 ring-1 ring-line">
          {(["moves", "flow", "valuation"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => {
                setTab(k);
                setSort(null);
                syncUrl(k, level);
              }}
              className="min-h-10 cursor-pointer whitespace-nowrap rounded-md px-3.5 text-sm font-medium text-ink-muted hover:text-ink aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
            >
              {t.tabs[k]}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          aria-label={t.search}
          className="min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-sm placeholder:text-ink-muted focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 sm:w-72"
        />
        <span className="text-xs text-ink-muted">{t.levelHints[level]}</span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="border-b border-line bg-paper text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-paper px-3 py-3 text-left font-medium">
                {t.cols.industry}
              </th>
              {columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={`px-2 py-3 font-medium ${c.className ?? ""}`}>
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key && s.dir === -1 ? 1 : -1 }))}
                      className={`inline-flex w-full cursor-pointer items-center justify-end gap-1 hover:text-ink ${sort?.key === c.key ? "text-ink" : ""}`}
                    >
                      {t.cols[c.key]}
                      {c.illustrative && "*"}
                      <ArrowUpDown size={12} className="opacity-60" />
                    </button>
                  ) : (
                    <span className="block text-left">
                      {t.cols[c.key]}
                      {c.illustrative && "*"}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(({ group: g, stocks, forceOpen }) => {
              const isOpen = forceOpen || open.has(g.key);
              const name = names[level][g.key] ?? g.key;
              return (
                <Fragment key={g.key}>
                  <tr className="border-b border-line hover:bg-forest-soft/40">
                    <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-semibold">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={interpolate(t.expand, { name })}
                        onClick={() => toggle(g.key)}
                        className="flex min-h-9 cursor-pointer items-center gap-2 text-left"
                      >
                        <ChevronRight size={16} className={`shrink-0 text-ink-muted transition-transform ${isOpen ? "rotate-90" : ""}`} />
                        <span>{name}</span>
                        <span className="text-xs font-normal text-ink-muted">{g.count}</span>
                      </button>
                    </th>
                    {columns.map((c) => (
                      <td key={c.key} className={`${cell} ${c.className ?? ""}`}>
                        {c.render(g, false)}
                      </td>
                    ))}
                  </tr>
                  {isOpen &&
                    stocks.map((s) => (
                      <tr key={s.key} className="border-b border-line bg-paper/60 text-[13px]">
                        <th scope="row" className="sticky left-0 z-10 bg-paper px-3 py-1.5 pl-11 text-left font-medium">
                          <Link href={`/${lang}/market/${s.key}`} className="text-forest hover:underline">
                            {s.key}
                          </Link>
                        </th>
                        {columns.map((c) => (
                          <td key={c.key} className={`${cell} py-1.5 ${c.className ?? ""}`}>
                            {c.render(s, true)}
                          </td>
                        ))}
                      </tr>
                    ))}
                </Fragment>
              );
            })}
            {groups.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-12 text-center text-ink-muted">
                  {t.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-4xl text-xs text-ink-muted">
        {hasIllustrative && <span className="font-medium">{t.illustrativeMark}. </span>}
        {t.notes[tab]}
      </p>
    </div>
  );
}
