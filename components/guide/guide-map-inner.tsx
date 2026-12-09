"use client";

/**
 * Rehber harita görünümü (Leaflet + OpenStreetMap karoları). Yalnızca istemcide yüklenir (guide-map.tsx).
 * Klinikler yeşil, barınak/bakımevleri turuncu işaretçi; tıklanınca küçük açılır kutu (ad, tür, telefon, Ara, Yol tarifi).
 */
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { MapInstitution } from "./guide-map";

const SAKARYA_CENTER: L.LatLngTuple = [40.75, 30.4];

function pin(color: string) {
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:22px;height:22px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });
}
const CLINIC_PIN = pin("#16A34A");
const SHELTER_PIN = pin("#F97316");

/** İşaretçilerin hepsi görünecek şekilde yakınlaştır. */
function FitBounds({ points }: { points: L.LatLngTuple[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0], 15);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
  }, [map, points]);
  return null;
}

export default function GuideMapInner({ items }: { items: MapInstitution[] }) {
  const points = items.map((i) => [i.lat, i.lng] as L.LatLngTuple);
  return (
    <MapContainer center={SAKARYA_CENTER} zoom={10} scrollWheelZoom={false} className="size-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> katkıcıları'
        maxZoom={19}
      />
      <FitBounds points={points} />
      {items.map((i) => (
        <Marker key={i.id} position={[i.lat, i.lng]} icon={i.isClinic ? CLINIC_PIN : SHELTER_PIN} title={i.name} alt={i.name}>
          <Popup>
            <div className="flex min-w-52 flex-col gap-1 font-sans">
              <span className={`text-xs font-semibold ${i.isClinic ? "text-ink-muted" : "text-orange-700"}`}>
                {i.typeLabel} · {i.districtLabel}
              </span>
              <span className="font-display text-base font-semibold leading-snug text-forest">{i.name}</span>
              {i.phoneText ? (
                <span className="tabular-nums text-ink">{i.phoneText}</span>
              ) : (
                <span className="text-ink-muted">Telefon bilgisi yok</span>
              )}
              <span className="mt-1.5 flex gap-2">
                {i.tel && (
                  <a
                    href={i.tel}
                    className="inline-flex min-h-9 items-center rounded-full bg-green px-3.5 text-sm font-semibold !text-white hover:bg-green-hover"
                  >
                    Ara
                  </a>
                )}
                {i.directions && (
                  <a
                    href={i.directions}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center rounded-full border border-forest/20 px-3.5 text-sm font-semibold !text-forest hover:bg-mint-soft"
                  >
                    Yol tarifi
                  </a>
                )}
              </span>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
