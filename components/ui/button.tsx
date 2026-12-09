import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Sitenin ortak düğmesi (hap şeklinde, 48 px, 15 px medium yazı, 18 px ikon).
 * - `primary`: koyu yeşil (#14532D) zemin, beyaz yazı — açık zeminler için ana eylem.
 * - `solid-light`: beyaz zemin, koyu yeşil yazı — fotoğraf/koyu zemin üstünde ana eylem.
 * - `glass`: yarı saydam cam (beyaz %10 + blur, beyaz %35 çerçeve), beyaz yazı — fotoğraf/koyu zemin üstünde ikincil eylem.
 * `href` verilirse bağlantı (next/link), verilmezse <button> olur. `iconRight` hover'da 2 px sağa kayar.
 */
export type ButtonVariant = "primary" | "solid-light" | "glass";

const BASE =
  "group/btn inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-medium outline-none transition-colors active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-[18px] [&_svg]:shrink-0";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-forest text-white hover:bg-forest-hover focus-visible:ring-green",
  "solid-light": "bg-white text-forest hover:bg-mint-soft focus-visible:ring-white focus-visible:ring-offset-transparent",
  glass:
    "border border-white/35 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 focus-visible:ring-white focus-visible:ring-offset-transparent",
};

type Common = { variant?: ButtonVariant; iconLeft?: ReactNode; iconRight?: ReactNode; className?: string; children: ReactNode };

export function buttonClass(variant: ButtonVariant = "primary", className?: string) {
  return cn(BASE, VARIANTS[variant], className);
}

function Content({ iconLeft, iconRight, children }: Pick<Common, "iconLeft" | "iconRight" | "children">) {
  return (
    <>
      {iconLeft}
      {children}
      {iconRight && (
        <span aria-hidden="true" className="inline-flex transition-transform duration-200 group-hover/btn:translate-x-0.5 motion-reduce:transition-none">
          {iconRight}
        </span>
      )}
    </>
  );
}

export function Button(
  props:
    | (Common & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">)
    | (Common & { href?: undefined } & Omit<ComponentProps<"button">, "className" | "children">),
) {
  const { variant = "primary", iconLeft, iconRight, className, children, ...rest } = props;
  const cls = buttonClass(variant, className);
  if (rest.href !== undefined) {
    return (
      <Link {...(rest as ComponentProps<typeof Link>)} className={cls}>
        <Content iconLeft={iconLeft} iconRight={iconRight}>
          {children}
        </Content>
      </Link>
    );
  }
  const { type = "button", ...buttonRest } = rest as ComponentProps<"button">;
  return (
    <button type={type} {...buttonRest} className={cls}>
      <Content iconLeft={iconLeft} iconRight={iconRight}>
        {children}
      </Content>
    </button>
  );
}
