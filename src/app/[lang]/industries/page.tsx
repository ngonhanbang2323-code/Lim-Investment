import type { Metadata } from "next";
import { getDictionary, resolveLocale } from "@/lib/i18n";
import { getSessionDate, dataSource } from "@/lib/market";
import { getIndustryStats, type Level } from "@/lib/market/industry-stats";
import { fmtDate } from "@/lib/format";
import { Container, DataBadge } from "@/components/ui";
import { IndustryStats, type Tab } from "@/components/industry-stats";

export async function generateMetadata({ params }: PageProps<"/[lang]/industries">): Promise<Metadata> {
  const t = await getDictionary(await resolveLocale(params));
  return { title: t.industryStats.title, description: t.industryStats.lead };
}

const TABS: Tab[] = ["moves", "flow", "valuation"];
const LEVELS: Level[] = ["sector", "industry"];

export default async function IndustriesPage({ params, searchParams }: PageProps<"/[lang]/industries">) {
  const lang = await resolveLocale(params);
  const t = await getDictionary(lang);
  const sp = await searchParams;
  const tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "moves";
  const level = LEVELS.includes(sp.level as Level) ? (sp.level as Level) : "industry";

  return (
    <>
      <div className="border-b border-line">
        <Container className="py-8">
          <h1 className="font-display text-h1 text-forest">{t.industryStats.title}</h1>
          <p className="mt-2 max-w-2xl text-ink-muted">{t.industryStats.lead}</p>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
            {t.common.session} {fmtDate(getSessionDate(), lang, { dateStyle: "full" })}
            <DataBadge source={dataSource} text={t.common} lang={lang} />
          </p>
        </Container>
      </div>
      <Container className="py-6">
        <IndustryStats
          data={{ sector: getIndustryStats("sector"), industry: getIndustryStats("industry") }}
          names={{ sector: t.market.sectors, industry: t.market.industries }}
          lang={lang}
          t={t.industryStats}
          initialTab={tab}
          initialLevel={level}
        />
      </Container>
    </>
  );
}
