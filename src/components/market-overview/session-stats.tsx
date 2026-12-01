import type { Locale } from "@/lib/i18n-config";
import type { Dictionary } from "@/dictionaries/vi";
import { fmtNumber, fmtPct, interpolate } from "@/lib/format";

type T = Dictionary["market"]["overview"];

export function SessionStats({
  breadth,
  turnover,
  volume,
  aboveMa,
  tracked,
  lang,
  t,
}: {
  breadth: { up: number; unchanged: number; down: number };
  turnover: number;
  volume: number;
  aboveMa: { ma20: number; ma50: number; ma200: number };
  tracked: number;
  lang: Locale;
  t: T;
}) {
  const total = breadth.up + breadth.unchanged + breadth.down || 1;
  const w = (n: number) => `${(n / total) * 100}%`;
  return (
    <dl className="divide-y divide-line">
      <div className="pb-4">
        <dt className="text-sm text-ink-muted">{t.breadth}</dt>
        <dd>
          <div className="mt-2 flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">
            <span className="bg-tone-up" style={{ width: w(breadth.up) }} />
            <span className="bg-tone-ref" style={{ width: w(breadth.unchanged) }} />
            <span className="bg-tone-down" style={{ width: w(breadth.down) }} />
          </div>
          <p className="tabular mt-2 flex flex-wrap gap-x-4 text-sm font-medium">
            <span className="text-tone-up">
              {breadth.up} {t.up}
            </span>
            <span className="text-tone-ref">
              {breadth.unchanged} {t.unchanged}
            </span>
            <span className="text-tone-down">
              {breadth.down} {t.down}
            </span>
          </p>
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-4 py-4">
        <dt className="text-sm text-ink-muted">{t.liquidity}</dt>
        <dd className="tabular text-right">
          <span className="text-xl font-semibold">
            {fmtNumber(turnover / 1e9, lang)} {t.bn}
          </span>
          <span className="block text-xs text-ink-muted">{interpolate(t.volume, { n: fmtNumber(volume / 1e6, lang, 1) })}</span>
        </dd>
      </div>
      <div className="pt-4">
        <dt className="text-sm text-ink-muted">
          {t.aboveMa}
          <span className="block text-xs">{interpolate(t.aboveMaNote, { n: tracked })}</span>
        </dt>
        <dd className="mt-3 grid grid-cols-3 gap-3">
          {(["ma20", "ma50", "ma200"] as const).map((k) => (
            <div key={k}>
              <p className="tabular flex justify-between text-xs">
                <span className="text-ink-muted">{k.toUpperCase()}</span>
                <span className="font-semibold">{fmtPct(aboveMa[k], lang, 0, false)}</span>
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <span className="block h-full bg-forest" style={{ width: `${aboveMa[k]}%` }} />
              </div>
            </div>
          ))}
        </dd>
      </div>
    </dl>
  );
}
