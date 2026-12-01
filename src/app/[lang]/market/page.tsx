import type { Metadata } from "next";
import { getDictionary, resolveLocale } from "@/lib/i18n";
import { intlLocale } from "@/lib/i18n-config";
import { getIndices, getQuotes, getScreenerRows, getSessionDate, dataSource, listStocks } from "@/lib/market";
import { fmtDate, fmtNumber, fmtPct, fmtSigned, interpolate, signTone, toneClass } from "@/lib/format";
import { Container, DataBadge, dataNote } from "@/components/ui";
import { Sparkline } from "@/components/sparkline";
import { PriceBoard, type BoardRow } from "@/components/price-board";
import { IndexChart } from "@/components/market-overview/index-chart";
import { Heatmap, LEGEND, type HeatStock } from "@/components/market-overview/heatmap";
import { Movers } from "@/components/market-overview/movers";
import { SessionStats } from "@/components/market-overview/session-stats";

export async function generateMetadata({ params }: PageProps<"/[lang]/market">): Promise<Metadata> {
  const t = await getDictionary(await resolveLocale(params));
  return { title: t.market.title, description: t.market.overview.lead };
}

const MOVERS = 10;
const card = "rounded-lg border border-line bg-surface p-4 sm:p-5";

export default async function MarketPage({ params }: PageProps<"/[lang]/market">) {
  const lang = await resolveLocale(params);
  const t = await getDictionary(lang);
  const o = t.market.overview;
  const indices = getIndices();
  const vnindex = indices.find((i) => i.code === "VNINDEX")!;
  const reference = vnindex.value - vnindex.change;
  const quotes = new Map(getQuotes().map((q) => [q.symbol, q]));
  const rows: BoardRow[] = listStocks().map((s) => ({ ...s, ...quotes.get(s.symbol)! }));
  const screener = getScreenerRows();

  const hose = rows.filter((r) => r.exchange === "HOSE");
  const heat: HeatStock[] = hose
    .filter((r) => r.value > 0)
    .map((r) => ({ symbol: r.symbol, sector: r.sector, value: r.value, changePct: r.changePct, atCeiling: r.price >= r.ceiling, atFloor: r.price <= r.floor }));
  const sorted = [...hose].sort((a, b) => a.changePct - b.changePct);
  const losers = sorted.filter((r) => r.changePct < 0).slice(0, MOVERS);
  const gainers = sorted.filter((r) => r.changePct > 0).slice(-MOVERS);
  const share = (k: "ma20" | "ma50" | "ma200") => (screener.filter((r) => r.price > r[k]).length / screener.length) * 100;

  return (
    <>
      <div className="border-b border-line">
        <Container className="py-8">
          <h1 className="font-display text-h1 text-forest">{t.market.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
            {t.common.session} {fmtDate(getSessionDate(), lang, { dateStyle: "full" })}
            <DataBadge source={dataSource} text={t.common} lang={lang} />
          </p>
        </Container>
      </div>

      <Container className="space-y-4 py-6">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {indices.map((idx) => {
            const tone = toneClass[signTone(idx.change)];
            return (
              <li key={idx.code} className={`${card} flex items-start justify-between gap-3 ${idx.code === "VNINDEX" ? "border-forest/60" : ""}`}>
                <div>
                  <h2 className="text-sm font-medium text-ink-muted">{t.market.indices[idx.code]}</h2>
                  <p className={`tabular mt-1 text-2xl font-semibold ${tone}`}>{fmtNumber(idx.value, lang, 2)}</p>
                  <p className={`tabular text-sm font-medium ${tone}`}>
                    {fmtSigned(idx.change, lang)} &nbsp;{fmtPct(idx.changePct, lang)}
                  </p>
                </div>
                <Sparkline values={idx.history.slice(-40).map((h) => h.value)} width={90} height={40} className={`mt-1 shrink-0 ${tone}`} />
              </li>
            );
          })}
        </ul>

        <div className="grid gap-4 xl:grid-cols-[1fr_1.35fr]">
          <section className={card}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg font-semibold">{t.market.indices.VNINDEX}</h2>
              <span className={`tabular font-medium ${toneClass[signTone(vnindex.change)]}`}>
                {fmtSigned(vnindex.change, lang)} ({fmtPct(vnindex.changePct, lang)})
              </span>
              <span className="text-sm text-ink-muted">{o.vsRef}</span>
            </div>
            <IndexChart
              history={vnindex.history}
              reference={reference}
              labels={o.ranges}
              refLabel={o.refShort}
              locale={intlLocale[lang]}
              title={t.market.indices.VNINDEX}
            />
            <p className="mt-2 text-xs text-ink-muted">{o.illustrativeHistory}</p>
          </section>

          <section className={card}>
            <h2 className="text-lg font-semibold">
              {o.heatmap} <span className="text-sm font-normal text-ink-muted">HOSE</span>
            </h2>
            <div className="mt-3 overflow-x-auto">
              <div className="min-w-[620px]">
                <Heatmap stocks={heat} sectorNames={t.market.sectors} lang={lang} />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ink-muted">
              <span>−5%</span>
              <span className="flex" aria-hidden="true">
                {LEGEND.map((c) => (
                  <span key={c} className="h-2.5 w-5" style={{ background: c }} />
                ))}
              </span>
              <span>+5%</span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-5" style={{ background: "#8e44c4" }} aria-hidden="true" /> {o.ceiling}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-5" style={{ background: "#1f8fbf" }} aria-hidden="true" /> {o.floor}
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">{o.heatmapBasis}</p>
          </section>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
          <section className={card}>
            <h2 className="mb-4 text-lg font-semibold">
              {o.sessionStats} <span className="text-sm font-normal text-ink-muted">HOSE</span>
            </h2>
            <SessionStats
              breadth={{ up: vnindex.advancers, unchanged: vnindex.unchanged, down: vnindex.decliners }}
              turnover={vnindex.turnover}
              volume={vnindex.volume}
              aboveMa={{ ma20: share("ma20"), ma50: share("ma50"), ma200: share("ma200") }}
              tracked={screener.length}
              lang={lang}
              t={o}
            />
          </section>
          <section className={card}>
            <h2 className="mb-4 text-lg font-semibold">
              {o.movers} <span className="text-sm font-normal text-ink-muted">HOSE</span>
            </h2>
            <Movers losers={losers} gainers={gainers} lang={lang} />
            <p className="mt-3 text-xs text-ink-muted">{interpolate(o.moversNote, { n: MOVERS })}</p>
          </section>
        </div>

        <section className="pt-8">
          <h2 className="mb-5 font-display text-h2 text-forest">{t.market.board}</h2>
          <PriceBoard rows={rows} lang={lang} t={{ ...t.market, search: t.common.search, noResults: t.common.noResults }} />
        </section>
        <p className="max-w-3xl text-xs text-ink-muted">{dataNote(dataSource, t.common)}</p>
      </Container>
    </>
  );
}
