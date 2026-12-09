type Place = {
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
};

/** Google Haritalar yol tarifi linki. Adres veya koordinat yoksa null. */
export function directionsUrl({ name, address, lat, lng }: Place): string | null {
  const base = "https://www.google.com/maps/dir/?api=1&destination=";
  if (lat !== null && lng !== null) return `${base}${lat},${lng}`;
  if (address && address.trim()) return `${base}${encodeURIComponent(`${name}, ${address}`)}`;
  return null;
}
