import Link from "next/link";
import type { Locale } from "@/lib/i18n-config";
import { fmtPct } from "@/lib/format";

export type Mover = { symbol: string; changePct: number };

/** Losers hang below the axis on the left, gainers rise above it on the right. */
export function Movers({ losers, gainers, lang }: { losers: Mover[]; gainers: Mover[]; lang: Locale }) {
  const max = Math.max(0.01, ...[...losers, ...gainers].map((m) => Math.abs(m.changePct)));
  const all = [...losers, ...gainers];
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] gap-x-1 px-2" style={{ gridTemplateColumns: `repeat(${all.length}, minmax(0, 1fr))` }}>
        {all.map((m) => {
          const up = m.changePct > 0;
          const h = `${(Math.abs(m.changePct) / max) * 100}%`;
          return (
            <Link key={m.symbol} href={`/${lang}/market/${m.symbol}`} className="group flex flex-col items-center text-center" title={`${m.symbol} ${fmtPct(m.changePct, lang)}`}>
              {/* Upper half: gainers' bars grow up from the axis. */}
              <div className="flex h-36 w-full flex-col justify-end px-1">
                {up && (
                  <>
                    <span className="tabular mb-1 whitespace-nowrap text-[11px] font-medium text-tone-up">{fmtPct(m.changePct, lang, 1)}</span>
                    <span className="block w-full rounded-t-sm bg-tone-up/85 group-hover:bg-tone-up" style={{ height: h }} />
                  </>
                )}
              </div>
              <div className="h-px w-full bg-line-strong" />
              {/* Lower half: losers' bars hang down. */}
              <div className="flex h-36 w-full flex-col justify-start px-1">
                {!up && (
                  <>
                    <span className="block w-full rounded-b-sm bg-tone-down/85 group-hover:bg-tone-down" style={{ height: h }} />
                    <span className="tabular mt-1 whitespace-nowrap text-[11px] font-medium text-tone-down">{fmtPct(m.changePct, lang, 1)}</span>
                  </>
                )}
              </div>
              <span className="mt-1 text-xs font-semibold text-ink group-hover:text-forest">{m.symbol}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
