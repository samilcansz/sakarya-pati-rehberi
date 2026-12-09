import Link from "next/link";
import { Fragment } from "react";

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

/** Blog metnindeki `[metin](/yol)` işaretlerini yeşil alt çizgili site içi bağlantıya çevirir. */
export function InlineText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const index = m.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <Link
        key={index}
        href={m[2]}
        className="font-medium text-forest underline decoration-green decoration-2 underline-offset-4 hover:decoration-forest"
      >
        {m[1]}
      </Link>,
    );
    last = index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>;
}

