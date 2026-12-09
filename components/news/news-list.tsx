"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { UnderlineTabs } from "@/components/filters/underline-tabs";
import { NEWS_SOURCE_TYPE_LABELS, type NewsItem, type NewsSourceType } from "@/content/haberler";
import { formatLongDate } from "@/lib/format";

type Tab = "tumu" | NewsSourceType;

/**
 * Haberler: kaynağa göre süzme (Tümü / Belediye / Basın, sayılı alt çizgili sekmeler) + fotoğrafsız editoryal liste.
 * Her haber bir satır: solda kaynak adı ve tarih, ortada başlık + özet, sağda "Kaynağa git ↗" (satırın tamamı tıklanır).
 */
export function NewsList({ news }: { news: NewsItem[] }) {
  const [tab, setTab] = useState<Tab>("tumu");
  const count = (t: NewsSourceType) => news.filter((n) => n.sourceType === t).length;
  const tabs = [
    { value: "tumu" as Tab, label: "Tümü", count: news.length },
    ...(Object.keys(NEWS_SOURCE_TYPE_LABELS) as NewsSourceType[]).map((t) => ({
      value: t as Tab,
      label: NEWS_SOURCE_TYPE_LABELS[t],
      count: count(t),
    })),
  ];
  const visible = tab === "tumu" ? news : news.filter((n) => n.sourceType === tab);

  return (
    <div className="flex flex-col">
      <UnderlineTabs tabs={tabs} selected={tab} onChange={setTab} label="Kaynak türü" className="border-b border-forest/10" />
      <p className="mt-5 text-sm text-ink-muted">Haberler kaynaklarından özetlenmiştir; tam metin için kaynağa gidin.</p>

      {visible.length === 0 ? (
        <p className="py-12 text-ink-muted">Bu kaynak türünde haber yok.</p>
      ) : (
        <ul className="mt-4 border-t border-forest/10" aria-live="polite">
          {visible.map((n) => (
            <li key={n.sourceUrl} className="relative border-b border-forest/10 transition-colors hover:bg-mint-soft/70">
              <article className="grid gap-x-8 gap-y-2 px-1 py-6 sm:px-3 md:grid-cols-[11rem_minmax(0,1fr)_auto] md:items-start">
                <p className="flex flex-wrap gap-x-2 text-sm text-ink-muted md:flex-col md:gap-0.5">
                  <span className="font-medium">{n.sourceName}</span>
                  {n.date && <time dateTime={n.date}>{formatLongDate(n.date)}</time>}
                </p>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h2 className="font-display text-xl font-semibold leading-snug tracking-tight text-forest sm:text-[22px]">{n.title}</h2>
                  <p className="line-clamp-3 max-w-[65ch] text-ink-muted md:line-clamp-2">{n.summary}</p>
                </div>
                <a
                  href={n.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 self-start whitespace-nowrap text-sm font-semibold text-forest underline decoration-green decoration-2 underline-offset-4 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-green md:min-h-0 md:pt-1"
                >
                  Kaynağa git
                  <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden="true" />
                  <span className="sr-only">: {n.sourceName} (yeni sekmede açılır)</span>
                </a>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
