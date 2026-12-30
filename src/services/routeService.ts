import { routeTowns } from '../data/routeTowns';

type Point = [longitude: number, latitude: number];
type Town = (typeof routeTowns)[number];

export const normalizePlace = (name: string) => name.toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/đ/g, 'dj').replace(/[^a-z0-9]+/g, ' ').trim();

const aliases: Record<string, string[]> = {
  'Gornji Vakuf': ['Uskoplje', 'Gornji Vakuf-Uskoplje'],
  Prozor: ['Rama', 'Prozor-Rama']
};

export function findRouteTown(query: string) {
  const key = normalizePlace(query);
  return routeTowns.find(([name]) => [name, ...(aliases[name] || [])]
    .some(label => normalizePlace(label) === key));
}

export function mentionsTown(text: string, names: string[]) {
  const normalized = ` ${normalizePlace(text)} `;
  return names.some(name => [name, ...(aliases[name] || [])].some(label =>
    normalized.includes(` ${normalizePlace(label)} `)
  ));
}

function nearbyTowns(points: Point[]) {
  const longitudeScale = 111 * Math.cos(points[0][1] * Math.PI / 180);
  return routeTowns.flatMap(([name, longitude, latitude]) => {
    let nearest = Infinity;
    let position = 0;
    for (let index = 1; index < points.length; index++) {
      const [lon, lat] = points[index - 1];
      const dx = (points[index][0] - lon) * longitudeScale;
      const dy = (points[index][1] - lat) * 111;
      const x = (longitude - lon) * longitudeScale;
      const y = (latitude - lat) * 111;
      const fraction = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      const distance = Math.hypot(x - fraction * dx, y - fraction * dy);
      if (distance < nearest) {
        nearest = distance;
        position = index + fraction;
      }
    }
    return nearest <= 3 ? [{ name, position }] : [];
  }).sort((a, b) => a.position - b.position).map(town => town.name);
}

export function townsNearPoint(longitude: number, latitude: number, radiusKm: number) {
  const longitudeScale = 111 * Math.cos(latitude * Math.PI / 180);
  return routeTowns
    .map(([name, townLon, townLat]) => {
      const dx = (townLon - longitude) * longitudeScale;
      const dy = (townLat - latitude) * 111;
      return { name, distanceKm: Math.round(Math.hypot(dx, dy) * 10) / 10 };
    })
    .filter(town => town.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function calculateRoute(from: Town, to: Town) {
  const coordinates = `${from[1]},${from[2]};${to[1]},${to[2]}`;
  const response = await fetch(
    `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coordinates}?overview=full&geometries=geojson`,
    { signal: AbortSignal.timeout(15000) }
  );
  if (!response.ok) throw new Error('Izračun rute trenutno nije dostupan.');
  const data = await response.json();
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || route?.geometry?.coordinates?.length < 2 || !route?.geometry?.coordinates) {
    throw new Error('Nema dostupne cestovne rute između odabranih mjesta.');
  }
  const intermediate = nearbyTowns(route.geometry.coordinates)
    .filter(name => name !== from[0] && name !== to[0]);
  return { towns: [from[0], ...intermediate, to[0]], kilometers: Math.round(route.distance / 1000) };
}
