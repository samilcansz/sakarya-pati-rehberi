import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BlogRow } from "@/components/blog/blog-row";
import { PageHeader } from "@/components/layout/page-header";
import { getBlogPosts, readingMinutes } from "@/content/blog";
import { formatLongDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Blog",
  description: "Sokak hayvanlarına yardım, sahiplenme ve bakım üzerine kısa, genel bilgilendirici yazılar.",
};

export default function BlogPage() {
  const [featured, ...rest] = getBlogPosts();
  return (
    <main className="flex-1">
      <PageHeader title="Patili dostlar için kısa rehberler" width="4xl">
        <p>Sokak hayvanlarına nasıl yardım edebileceğine ve sahiplenmeye dair genel bilgiler.</p>
      </PageHeader>

      <div className="mx-auto w-full max-w-4xl px-4 pb-20 pt-4 sm:pb-28">
        {featured && (
          // Öne çıkan: en yeni yazı, fotoğrafsız geniş blok.
          <article aria-labelledby="one-cikan" className="group relative flex flex-col gap-4 border-b border-forest/10 pb-12">
            <p className="text-sm text-ink-muted">
              <time dateTime={featured.date}>{formatLongDate(featured.date)}</time> · {readingMinutes(featured)} dk okuma
            </p>
            <h2
              id="one-cikan"
              className="max-w-3xl font-display text-[clamp(32px,4.5vw,48px)] font-semibold leading-[1.1] tracking-[-0.02em] text-forest transition-colors group-hover:text-green-hover"
            >
              <Link href={`/blog/${featured.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-green">
                {featured.title}
              </Link>
            </h2>
            <p className="line-clamp-3 max-w-[62ch] text-lg leading-relaxed text-ink-muted">{featured.excerpt}</p>
            <span className="inline-flex items-center gap-1.5 font-semibold text-forest" aria-hidden="true">
              Yazıyı oku
              <ArrowRight className="size-5 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={2} />
            </span>
          </article>
        )}

        {rest.length > 0 && (
          <section aria-labelledby="diger-yazilar" className="pt-4">
            <h2 id="diger-yazilar" className="sr-only">
              Diğer yazılar
            </h2>
            <ul>
              {rest.map((p, i) => (
                <BlogRow key={p.slug} post={p} number={i + 1} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
