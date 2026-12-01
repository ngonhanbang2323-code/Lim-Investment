"use client";

import { useEffect, useRef, useState } from "react";
import { AreaSeries, LineStyle, createChart, type IChartApi, type UTCTimestamp } from "lightweight-charts";
import { cssVar, useEffectiveTheme } from "@/lib/theme";

type Range = "1w" | "1m" | "3m" | "6m" | "1y";
const SESSIONS: Record<Range, number> = { "1w": 5, "1m": 21, "3m": 63, "6m": 126, "1y": 250 };
const toTime = (d: string) => (Date.parse(d + "T00:00:00Z") / 1000) as UTCTimestamp;

/** Index level over time with the reference (previous close) drawn as a dashed line. */
export function IndexChart({
  history,
  reference,
  labels,
  refLabel,
  locale,
  title,
}: {
  history: { time: string; value: number }[];
  reference: number;
  labels: Record<Range, string>;
  refLabel: string;
  locale: string;
  title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [range, setRange] = useState<Range>("3m");
  const theme = useEffectiveTheme();

  useEffect(() => {
    if (!ref.current) return;
    const last = history[history.length - 1]?.value ?? reference;
    const line = cssVar(last >= reference ? "--tone-up" : "--tone-down");
    const chart = createChart(ref.current, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: cssVar("--c-ink-muted"), fontFamily: "inherit", attributionLogo: false },
      grid: { vertLines: { visible: false }, horzLines: { color: cssVar("--c-grid") } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
      handleScroll: false,
      handleScale: false,
      localization: { locale, priceFormatter: (p: number) => p.toFixed(2) },
    });
    const series = chart.addSeries(AreaSeries, { lineColor: line, topColor: line + "40", bottomColor: line + "05", lineWidth: 2 });
    series.setData(history.map((h) => ({ time: toTime(h.time), value: h.value })));
    series.createPriceLine({ price: reference, color: cssVar("--tone-ref"), lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true, title: refLabel });
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [history, reference, refLabel, locale, theme]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || history.length < 2) return;
    const n = Math.min(SESSIONS[range], history.length);
    chart.timeScale().setVisibleRange({ from: toTime(history[history.length - n].time), to: toTime(history[history.length - 1].time) });
  }, [range, history, theme]);

  return (
    <div>
      <div role="group" aria-label={title} className="flex justify-end gap-1">
        {(Object.keys(SESSIONS) as Range[]).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={range === r}
            onClick={() => setRange(r)}
            className="min-h-9 min-w-10 cursor-pointer rounded-md px-2 text-sm font-medium text-ink-muted hover:bg-forest-soft aria-pressed:bg-forest-soft aria-pressed:text-ink"
          >
            {labels[r]}
          </button>
        ))}
      </div>
      <div ref={ref} role="img" aria-label={title} className="mt-2 h-[340px] w-full" />
    </div>
  );
}
