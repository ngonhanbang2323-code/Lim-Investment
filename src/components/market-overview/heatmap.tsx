import Link from "next/link";
import type { Locale } from "@/lib/i18n-config";
import type { Sector } from "@/lib/market/types";
import { fmtPct } from "@/lib/format";
import { squarify } from "@/lib/treemap";

export type HeatStock = { symbol: string; sector: Sector; value: number; changePct: number; atCeiling: boolean; atFloor: boolean };

// Layout space; tiles are rendered as percentages of it, so the map scales with its box.
const W = 1000;
const H = 560;
const HEADER = 24;

// Colour steps for % change, matching the legend (Vietnamese board: purple ceiling, cyan floor).
const STEPS: [number, string][] = [
  [-5, "#9b2c2c"],
  [-3, "#c2413b"],
  [-1, "#8f4d4a"],
  [-0.01, "#7b5f55"],
  [0.01, "#7a6b2e"],
  [1, "#3f7d55"],
  [3, "#2f9455"],
  [5, "#22a35a"],
  [Infinity, "#14853f"],
];
export const LEGEND = STEPS.slice(0, -1).map(([, c]) => c);
const CEIL = "#8e44c4";
const FLOOR = "#1f8fbf";

function colour(s: HeatStock) {
  if (s.atCeiling) return CEIL;
  if (s.atFloor) return FLOOR;
  return STEPS.find(([max]) => s.changePct <= max)![1];
}

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export function Heatmap({
  stocks,
  sectorNames,
  lang,
}: {
  stocks: HeatStock[];
  sectorNames: Record<Sector, string>;
  lang: Locale;
}) {
  const bySector = new Map<Sector, HeatStock[]>();
  for (const s of stocks) bySector.set(s.sector, [...(bySector.get(s.sector) ?? []), s]);
  const groups = [...bySector.entries()].map(([sector, list]) => {
    const total = list.reduce((a, s) => a + s.value, 0);
    // Sector move weighted by turnover, as shown in each sector header.
    const change = total ? list.reduce((a, s) => a + s.changePct * s.value, 0) / total : 0;
    return { sector, list, total, change };
  });
  const sectorTiles = squarify(groups, (g) => g.total, { x: 0, y: 0, w: W, h: H });

  return (
    <div className="relative w-full overflow-hidden rounded-md bg-line" style={{ aspectRatio: `${W} / ${H}` }}>
      {sectorTiles.map(({ x, y, w, h, item: g }) => {
        const header = h > 60 && w > 70;
        const inner = { x: x + 1, y: y + (header ? HEADER : 1), w: w - 2, h: h - (header ? HEADER : 1) - 1 };
        return (
          <div key={g.sector}>
            {header && (
              <div
                className="absolute flex items-center gap-1.5 overflow-hidden px-1.5 text-[11px] font-semibold whitespace-nowrap text-ink"
                style={{ left: pct(x, W), top: pct(y, H), width: pct(w, W), height: pct(HEADER, H) }}
                title={`${sectorNames[g.sector]} ${fmtPct(g.change, lang)}`}
              >
                <span className="truncate">{sectorNames[g.sector]}</span>
                <span className={g.change > 0 ? "text-tone-up" : g.change < 0 ? "text-tone-down" : "text-tone-ref"}>{fmtPct(g.change, lang)}</span>
              </div>
            )}
            {squarify(g.list, (s) => s.value, inner).map((tile) => {
              const s = tile.item;
              const area = tile.w * tile.h;
              const size = area > 26000 ? "text-2xl" : area > 9000 ? "text-base" : area > 3200 ? "text-xs" : "text-[10px]";
              return (
                <Link
                  key={s.symbol}
                  href={`/${lang}/market/${s.symbol}`}
                  title={`${s.symbol} ${fmtPct(s.changePct, lang)}`}
                  className="absolute flex flex-col items-center justify-center overflow-hidden border border-black/25 text-center leading-tight text-white hover:z-10 hover:outline hover:outline-2 hover:outline-white"
                  style={{ left: pct(tile.x, W), top: pct(tile.y, H), width: pct(tile.w, W), height: pct(tile.h, H), background: colour(s) }}
                >
                  {area > 1400 && <span className={`font-semibold ${size}`}>{s.symbol}</span>}
                  {area > 3200 && <span className={area > 26000 ? "text-lg" : "text-[10px]"}>{fmtPct(s.changePct, lang)}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
