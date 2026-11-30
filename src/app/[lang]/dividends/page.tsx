import type { Metadata } from "next";
import { getDictionary, resolveLocale } from "@/lib/i18n";
import { dividendLookedUpAt, dividendYield, listDividendEvents, weekStart } from "@/lib/dividends";
import { listStocks } from "@/lib/market";
import { fmtDate, interpolate } from "@/lib/format";
import { Container, PageHeader } from "@/components/ui";
import { DividendCalendar } from "@/components/dividend-calendar";

export async function generateMetadata({ params }: PageProps<"/[lang]/dividends">): Promise<Metadata> {
  const t = await getDictionary(await resolveLocale(params));
  return { title: t.dividends.title, description: t.dividends.lead };
}

export default async function DividendsPage({ params }: PageProps<"/[lang]/dividends">) {
  const lang = await resolveLocale(params);
  const t = await getDictionary(lang);
  const covered = new Set(listStocks().map((s) => s.symbol));
  const rows = listDividendEvents().map((e) => ({ ...e, yield: dividendYield(e), week: weekStart(e.exDate), linkable: covered.has(e.symbol) }));
  const lookedUp = fmtDate(dividendLookedUpAt, lang, { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <PageHeader title={t.dividends.title} lead={t.dividends.lead} />
      <Container className="py-10">
        <DividendCalendar rows={rows} lang={lang} t={t.dividends} />
        <div className="mt-10 max-w-3xl space-y-2 text-xs text-ink-muted">
          <p>{interpolate(t.dividends.sources, { time: lookedUp })}</p>
          <p>{t.dividends.method}</p>
          <p>{t.footer.disclaimer}</p>
        </div>
      </Container>
    </>
  );
}
