/**
 * Ana sayfadaki Sakarya ilçe haritasını üretir (CLAUDE.md bölüm 5, "İlçe haritası").
 *
 *   npx tsx scripts/build-district-map.ts [--keep 15%]
 *
 * Girdi: data/kaynak/sakarya-ilceler-osm.json — OSM Overpass çıktısı (out geom), şu sorguyla:
 *   [out:json][timeout:150];
 *   area["boundary"="administrative"]["admin_level"="4"]["name"="Sakarya"]->.a;
 *   rel(area.a)["boundary"="administrative"]["admin_level"="6"];
 *   out geom;
 * Çıktı: data/geo/sakarya-ilceler.json — her ilçe için bizim slug'ımız, SVG path'i ve etiket noktası.
 *
 * Sınırlar mapshaper ile topolojiyi koruyarak sadeleştirilir (komşu ilçeler arasında boşluk/örtüşme olmaz),
 * sonra enlem düzeltmeli eşdikdörtgen izdüşümle SVG koordinatlarına çevrilir.
 * Harita verisi © OpenStreetMap katkıcıları (ODbL).
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import mapshaper from "mapshaper";
import osmtogeojson from "osmtogeojson";
import { DISTRICTS } from "../lib/constants";

const ROOT = path.resolve(__dirname, "..");
const SOURCE = path.join(ROOT, "data/kaynak/sakarya-ilceler-osm.json");
const OUTPUT = path.join(ROOT, "data/geo/sakarya-ilceler.json");

const WIDTH = 1000; // viewBox genişliği
const keepArg = process.argv.indexOf("--keep");
const KEEP = keepArg > -1 ? process.argv[keepArg + 1] : "15%";

type Position = [number, number];
type Geometry = { type: "Polygon"; coordinates: Position[][] } | { type: "MultiPolygon"; coordinates: Position[][][] };
type Feature = { properties: { name: string; lx: number; ly: number; area: number }; geometry: Geometry };

const fold = (s: string) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

async function main() {
  const osm = JSON.parse(readFileSync(SOURCE, "utf8"));
  const geo = osmtogeojson(osm, { flatProperties: true }) as { features: { properties: Record<string, unknown>; geometry: { type: string } }[] };
  const polygons = {
    type: "FeatureCollection",
    features: geo.features
      .filter((f) => f.geometry && /Polygon$/.test(f.geometry.type) && f.properties.admin_level === "6")
      .map((f) => ({ type: "Feature", properties: { name: f.properties.name }, geometry: f.geometry })),
  };
  if (polygons.features.length !== DISTRICTS.length) {
    throw new Error(`${DISTRICTS.length} ilçe bekleniyordu, ${polygons.features.length} sınır bulundu`);
  }

  const out = await mapshaper.applyCommands(
    `-i in.json -simplify ${KEEP} keep-shapes -clean ` +
      `-each "lx=this.innerX, ly=this.innerY, area=this.area" -o out.json format=geojson precision=0.00001`,
    { "in.json": polygons },
  );
  const features = (JSON.parse(String(out["out.json"])) as { features: Feature[] }).features;

  // Sınır kutusu ve izdüşüm
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
  const rings = (g: Geometry) => (g.type === "Polygon" ? g.coordinates : g.coordinates.flat());
  for (const f of features)
    for (const ring of rings(f.geometry))
      for (const [lon, lat] of ring) {
        minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
        minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
      }
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const scale = WIDTH / ((maxLon - minLon) * k);
  const height = Math.round((maxLat - minLat) * scale);
  const px = ([lon, lat]: Position): Position => [(lon - minLon) * k * scale, (maxLat - lat) * scale];
  const r = (n: number) => Math.round(n * 10) / 10;

  const bySlug = new Map(DISTRICTS.map((d) => [fold(d.name), d]));
  const districts = features.map((f) => {
    const district = bySlug.get(fold(f.properties.name));
    if (!district) throw new Error(`OSM ilçesi eşleşmedi: ${f.properties.name}`);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const d = rings(f.geometry)
      .map((ring) => {
        const pts = ring.slice(0, -1).map(px);
        for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return "M" + pts.map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";
      })
      .join("");
    const [lx, ly] = px([f.properties.lx, f.properties.ly]);
    // İlçenin içine sığan en büyük etiket boyutu (viewBox birimi; yaklaşık: yazı genişliği ≈ harf × 0,6 × boyut).
    // Bileşen, ekran boyutuna göre seçtiği yazı boyutu bundan büyükse etiketi sadece hover/seçimde gösterir.
    const room = Math.min(lx - x0, x1 - lx) * 2 - 10;
    const labelMax = Math.floor(Math.min(room / (district.name.length * 0.6), (y1 - y0) / 2.4));
    return { slug: district.slug, name: district.name, d, lx: r(lx), ly: r(ly), labelMax };
  });
  districts.sort((a, b) => DISTRICTS.findIndex((d) => d.slug === a.slug) - DISTRICTS.findIndex((d) => d.slug === b.slug));
  const missing = DISTRICTS.filter((d) => !districts.some((x) => x.slug === d.slug));
  if (missing.length) throw new Error(`Eksik ilçe: ${missing.map((d) => d.name).join(", ")}`);

  const json = JSON.stringify({
    attribution: "Harita verisi © OpenStreetMap katkıcıları (ODbL)",
    source: `OSM Overpass, ${osm.osm3s?.timestamp_osm_base ?? "?"}`,
    width: WIDTH,
    height,
    districts,
  });
  writeFileSync(OUTPUT, json + "\n");
  console.log(`${districts.length} ilçe → ${path.relative(ROOT, OUTPUT)} (${(json.length / 1024).toFixed(1)} KB, sadeleştirme ${KEEP})`);
  console.log("En büyük etiket boyutu:", districts.map((d) => `${d.name} ${d.labelMax}`).join(", "));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
