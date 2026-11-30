"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n-config";
import type { Dictionary } from "@/dictionaries/vi";
import type { DividendEvent, DividendType } from "@/lib/dividends";
import { fmtDate, fmtNumber, fmtPct, interpolate } from "@/lib/format";
import { buttonStyles, inputStyles } from "./ui";
import { ChevronRight } from "./icons";

type Row = DividendEvent & { yield: number | null; week: string; linkable: boolean };
type T = Dictionary["dividends"];
type SearchMode = "symbol" | "exchange";
type Search = { mode: SearchMode; text: string; from: string; to: string };

const TYPES: DividendType[] = ["cash", "stock", "bonus", "rights"];
const PAGE_SIZES = [10, 20, 50] as const;
const typeTone: Record<DividendType, string> = {
  cash: "bg-forest-soft text-forest",
  stock: "bg-lim/10 text-lim",
  bonus: "bg-lim/10 text-lim",
  rights: "bg-paper text-ink-muted ring-1 ring-line-strong",
};
const COLUMNS = ["symbol", "exchange", "exDate", "recordDate", "payDate", "type", "detail", "price", "yield"] as const;

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="min-h-10 cursor-pointer rounded-full border border-line-strong bg-surface px-4 text-sm hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-on-forest"
    >
      {children}
    </button>
  );
}

function Pager({ page, pages, size, onPage, onSize, t }: { page: number; pages: number; size: number; onPage: (p: number) => void; onSize: (s: number) => void; t: T }) {
  const navBtn =
    "flex size-10 cursor-pointer items-center justify-center text-ink hover:bg-forest-soft disabled:cursor-not-allowed disabled:text-ink-muted/50 disabled:hover:bg-transparent";
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 text-sm">
      <span className="tabular" aria-live="polite">
        {interpolate(t.page, { page, pages })}
      </span>
      <label className="flex items-center gap-2">
        <select value={size} onChange={(e) => onSize(Number(e.target.value))} className={`${inputStyles} min-h-10 w-20 py-1.5`}>
          {PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <span>{t.rowsPerPage}</span>
      </label>
      <div className="flex overflow-hidden rounded-md border border-line-strong bg-surface">
        <button type="button" aria-label={t.prevPage} disabled={page <= 1} onClick={() => onPage(page - 1)} className={`${navBtn} border-r border-line-strong`}>
          <ChevronRight size={18} className="rotate-180" />
        </button>
        <button type="button" aria-label={t.nextPage} disabled={page >= pages} onClick={() => onPage(page + 1)} className={navBtn}>
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

export function DividendCalendar({ rows, lang, t }: { rows: Row[]; lang: Locale; t: T }) {
  const firstDate = rows[0]?.exDate ?? "";
  const lastDate = rows[rows.length - 1]?.exDate ?? "";
  const initial: Search = { mode: "symbol", text: "", from: firstDate, to: lastDate };

  // The form edits a draft; "View" applies it, like the reference toolbar.
  const [draft, setDraft] = useState<Search>(initial);
  const [search, setSearch] = useState<Search>(initial);
  const [type, setType] = useState<DividendType | "">("");
  const [size, setSize] = useState<number>(20);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.text.trim().toLowerCase();
    const [from, to] = search.from && search.to && search.from > search.to ? [search.to, search.from] : [search.from, search.to];
    return rows.filter((r) => {
      if (type && r.type !== type) return false;
      if (from && r.exDate < from) return false;
      if (to && r.exDate > to) return false;
      if (!q) return true;
      if (search.mode === "symbol") return r.symbol.toLowerCase().includes(q);
      return r.exchange.toLowerCase().includes(q) || t.exchanges[r.exchange].toLowerCase().includes(q);
    });
  }, [rows, search, type, t.exchanges]);

  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const weeks = useMemo(() => {
    const groups = new Map<string, Row[]>();
    for (const r of filtered.slice((current - 1) * size, current * size)) groups.set(r.week, [...(groups.get(r.week) ?? []), r]);
    return [...groups.entries()];
  }, [filtered, current, size]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSearch(draft);
    setPage(1);
  };

  const day = (iso: string | null) => (iso ? fmtDate(iso + "T00:00:00+07:00", lang, { day: "2-digit", month: "2-digit", year: "numeric" }) : null);
  const na = <span className="text-ink-muted">{t.na}</span>;

  const detail = (r: Row) => {
    const parts: string[] = [];
    if (r.cash != null) parts.push(interpolate(t.cashPerShare, { amount: fmtNumber(r.cash, lang) }));
    if (r.ratio) parts.push(interpolate(t.ratio, { ratio: r.ratio }));
    if (r.issuePrice != null) parts.push(interpolate(t.issuePrice, { price: fmtNumber(r.issuePrice, lang) }));
    const period =
      r.year == null ? null : r.batch != null ? interpolate(t.batchLabel, { batch: r.batch, year: r.year }) : interpolate(t.yearLabel, { year: r.year });
    return (
      <>
        <span className="font-medium">{parts.join(", ")}</span>
        {period && <span className="block text-xs text-ink-muted">{period}</span>}
      </>
    );
  };

  const pager = (
    <Pager
      page={current}
      pages={pages}
      size={size}
      t={t}
      onPage={setPage}
      onSize={(s) => {
        setSize(s);
        setPage(1);
      }}
    />
  );

  return (
    <div>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-x-4 gap-y-3 rounded-lg border border-line bg-surface p-4">
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <legend className="sr-only">{t.searchBy}</legend>
          {(["symbol", "exchange"] as const).map((m) => (
            <label key={m} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="radio"
                name="search-mode"
                checked={draft.mode === m}
                onChange={() => setDraft((d) => ({ ...d, mode: m, text: "" }))}
                className="size-4 accent-forest"
              />
              {m === "symbol" ? t.bySymbol : t.byExchange}
            </label>
          ))}
          <input
            type="search"
            aria-label={draft.mode === "symbol" ? t.bySymbol : t.byExchange}
            value={draft.text}
            onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
            placeholder={draft.mode === "symbol" ? t.symbolPlaceholder : t.exchangePlaceholder}
            className={`${inputStyles} w-44 ${draft.mode === "symbol" ? "uppercase placeholder:normal-case" : ""}`}
          />
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <legend className="sr-only">{t.dateRange}</legend>
          <label className="flex items-center gap-2 text-sm font-semibold">
            {t.from}
            <input
              type="date"
              value={draft.from}
              onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
              className={`${inputStyles} w-auto font-normal`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            {t.to}
            <input
              type="date"
              value={draft.to}
              onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
              className={`${inputStyles} w-auto font-normal`}
            />
          </label>
        </fieldset>
        <button type="submit" className={buttonStyles.primary}>
          {t.view}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-muted">{t.filterType}</legend>
          <div className="flex flex-wrap gap-2">
            <Chip
              active={!type}
              onClick={() => {
                setType("");
                setPage(1);
              }}
            >
              {t.all}
            </Chip>
            {TYPES.map((k) => (
              <Chip
                key={k}
                active={type === k}
                onClick={() => {
                  setType(k);
                  setPage(1);
                }}
              >
                {t.types[k]}
              </Chip>
            ))}
          </div>
        </fieldset>
        {pager}
      </div>

      {weeks.length === 0 && <p className="mt-10 text-ink-muted">{t.empty}</p>}

      {weeks.map(([week, items]) => {
        const end = new Date(week + "T00:00:00Z");
        end.setUTCDate(end.getUTCDate() + 4);
        return (
          <section key={week} className="mt-8">
            <h2 className="font-display text-2xl text-forest">
              {interpolate(t.week, { from: day(week)!, to: day(end.toISOString().slice(0, 10))! })}
            </h2>
            <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="tabular w-full min-w-[880px] text-sm">
                <thead className="border-b border-line bg-paper text-ink-muted">
                  <tr>
                    {COLUMNS.map((c) => (
                      <th key={c} scope="col" className={`px-3 py-2.5 font-medium ${c === "price" || c === "yield" ? "text-right" : "text-left"}`}>
                        {t.cols[c]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((r, i) => (
                    <tr key={`${r.symbol}-${r.type}-${i}`} className="align-top">
                      <th scope="row" className="px-3 py-2.5 text-left font-semibold">
                        {r.linkable ? (
                          <Link href={`/${lang}/market/${r.symbol}`} className="text-forest hover:underline">
                            {r.symbol}
                          </Link>
                        ) : (
                          r.symbol
                        )}
                      </th>
                      <td className="px-3 py-2.5">{t.exchanges[r.exchange]}</td>
                      <td className="px-3 py-2.5 font-medium">{day(r.exDate)}</td>
                      <td className="px-3 py-2.5">{day(r.recordDate) ?? na}</td>
                      <td className="px-3 py-2.5">{day(r.payDate) ?? na}</td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${typeTone[r.type]}`}>{t.types[r.type]}</span>
                      </td>
                      <td className="px-3 py-2.5">{detail(r)}</td>
                      <td className="px-3 py-2.5 text-right">
                        {r.price != null ? (
                          <>
                            {fmtNumber(r.price, lang)}
                            {r.priceSession && <span className="block text-xs text-ink-muted">{interpolate(t.priceSession, { date: day(r.priceSession)! })}</span>}
                          </>
                        ) : (
                          na
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium">{r.yield != null ? fmtPct(r.yield, lang, 2, false) : r.type === "cash" ? na : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {filtered.length > 0 && <div className="mt-6">{pager}</div>}
    </div>
  );
}
