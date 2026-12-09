import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { readingMinutes, type BlogPost } from "@/content/blog";
import { formatLongDate } from "@/lib/format";

/**
 * Blog listesinde bir yazı satırı (kart/kapak/etiket yok): solda büyük soluk numara, ortada başlık + tek satır özet,
 * sağda okuma süresi ve ok. Hover'da başlık yeşile döner, ok sağa kayar. Satırın tamamı tıklanır.
 */
export function BlogRow({ post, number }: { post: BlogPost; number: number }) {
  return (
    <li className="relative border-b border-forest/10">
      <article className="group grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-x-4 gap-y-2 py-7 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:gap-x-6">
        <span className="font-display text-3xl font-semibold tabular-nums leading-none text-forest/25 sm:text-4xl" aria-hidden="true">
          {String(number).padStart(2, "0")}
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 className="font-display text-[22px] font-semibold leading-snug tracking-tight text-forest transition-colors group-hover:text-green-hover sm:text-2xl">
            <Link href={`/blog/${post.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-green">
              {post.title}
            </Link>
          </h3>
          <p className="line-clamp-2 text-ink-muted sm:line-clamp-1">{post.excerpt}</p>
          <p className="text-sm text-ink-muted sm:hidden">
            <time dateTime={post.date}>{formatLongDate(post.date)}</time> · {readingMinutes(post)} dk okuma
          </p>
        </div>
        <span className="hidden items-center gap-3 whitespace-nowrap pt-1.5 text-sm text-ink-muted sm:flex" aria-hidden="true">
          {readingMinutes(post)} dk okuma
          <ArrowRight className="size-5 text-forest transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={2} />
        </span>
      </article>
    </li>
  );
}
