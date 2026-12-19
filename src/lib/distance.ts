function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceHe(km: number | null): string {
  if (km === null || Number.isNaN(km)) return 'עדיין לא חוּשב';
  if (km < 0.8) return 'קרובים מתמיד • פחות מק"מ';
  if (km < 10) return `${km.toFixed(1)} ק"מ`;
  return `${Math.round(km)} ק"מ`;
}
