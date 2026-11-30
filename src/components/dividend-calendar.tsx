"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n-config";
import type { Dictionary } from "@/dictionaries/vi";
import type { DividendEvent, DividendExchange, DividendType } from "@/lib/dividends";
import { fmtDate, fmtNumber, fmtPct, interpolate } from "@/lib/format";

type Row = DividendEvent & { yield: number | null; week: string; linkable: boolean };
type T = Dictionary["dividends"];

const TYPES: DividendType[] = ["cash", "stock", "bonus", "rights"];
const EXCHANGES: DividendExchange[] = ["HOSE", "HNX", "UPCOM"];
const typeTone: Record<DividendType, string> = {
  cash: "bg-forest-soft text-forest",
  stock: "bg-lim/10 text-lim",
  bonus: "bg-lim/10 text-lim",
  rights: "bg-paper text-ink-muted ring-1 ring-line-strong",
};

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

export function DividendCalendar({ rows, lang, t }: { rows: Row[]; lang: Locale; t: T }) {
  const [type, setType] = useState<DividendType | "">("");
  const [exchange, setExchange] = useState<DividendExchange | "">("");

  const weeks = useMemo(() => {
    const visible = rows.filter((r) => (!type || r.type === type) && (!exchange || r.exchange === exchange));
    const groups = new Map<string, Row[]>();
    for (const r of visible) groups.set(r.week, [...(groups.get(r.week) ?? []), r]);
    return [...groups.entries()];
  }, [rows, type, exchange]);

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

  return (
    <div>
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-muted">{t.filterType}</legend>
          <div className="flex flex-wrap gap-2">
            <Chip active={!type} onClick={() => setType("")}>
              {t.all}
            </Chip>
            {TYPES.map((k) => (
              <Chip key={k} active={type === k} onClick={() => setType(k)}>
                {t.types[k]}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-muted">{t.filterExchange}</legend>
          <div className="flex flex-wrap gap-2">
            <Chip active={!exchange} onClick={() => setExchange("")}>
              {t.all}
            </Chip>
            {EXCHANGES.map((k) => (
              <Chip key={k} active={exchange === k} onClick={() => setExchange(k)}>
                {t.exchanges[k]}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>

      {weeks.length === 0 && <p className="mt-10 text-ink-muted">{t.empty}</p>}

      {weeks.map(([week, items]) => {
        const end = new Date(week + "T00:00:00Z");
        end.setUTCDate(end.getUTCDate() + 4);
        return (
          <section key={week} className="mt-10">
            <h2 className="font-display text-2xl text-forest">
              {interpolate(t.week, { from: day(week)!, to: day(end.toISOString().slice(0, 10))! })}
            </h2>
            <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="tabular w-full min-w-[960px] text-sm">
                <thead className="border-b border-line bg-paper text-ink-muted">
                  <tr>
                    {(["symbol", "exchange", "exDate", "recordDate", "payDate", "type", "detail", "price", "yield", "verified"] as const).map((c) => (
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
                      <td className="px-3 py-2.5 text-xs">
                        {r.verified ? <span className="text-tone-up">✓ {t.verifiedYes}</span> : <span className="text-tone-ref">! {t.verifiedNo}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
