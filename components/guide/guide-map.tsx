"use client";

import dynamic from "next/dynamic";

/** Haritaya gönderilen sade kurum verisi (sunucuda hazırlanır). */
export type MapInstitution = {
  id: string;
  name: string;
  isClinic: boolean;
  typeLabel: string;
  districtLabel: string;
  lat: number;
  lng: number;
  phoneText: string | null;
  tel: string | null;
  directions: string | null;
};

// Leaflet `window` kullanır: yalnızca istemcide yüklenir.
const GuideMapInner = dynamic(() => import("./guide-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="grid size-full place-items-center bg-mint-soft text-ink-muted motion-safe:animate-pulse">Harita yükleniyor…</div>
  ),
});

export function GuideMap({ items }: { items: MapInstitution[] }) {
  return (
    <div
      role="region"
      aria-label="Kurumların haritası"
      className="isolate h-[70vh] min-h-96 overflow-hidden rounded-3xl border border-forest/10"
    >
      <GuideMapInner items={items} />
    </div>
  );
}
