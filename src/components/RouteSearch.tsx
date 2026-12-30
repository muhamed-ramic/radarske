import { useState, type FormEvent } from 'react';
import { routeTowns } from '../data/routeTowns';
import type { Canton, ScrapedRadarResponse } from '../data/fallbackData';
import { fetchRadarData } from '../services/radarService';
import { calculateRoute, findRouteTown, mentionsTown } from '../services/routeService';
import { AnnouncedRadarList } from './AnnouncedRadarList';
import { StationaryRadarList } from './StationaryRadarList';

export function RouteSearch({ cantons }: { cantons: Canton[] }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    route: Awaited<ReturnType<typeof calculateRoute>>;
    feeds: ScrapedRadarResponse[];
    incomplete: boolean;
  } | null>(null);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setResult(null);
    const start = findRouteTown(from);
    const end = findRouteTown(to);
    if (!start || !end || start === end) {
      setError('Odaberite dva različita mjesta iz ponuđene liste.');
      return;
    }

    setLoading(true);
    try {
      const route = await calculateRoute(start, end);
      const feeds: ScrapedRadarResponse[] = [];
      let incomplete = false;
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Sarajevo' }).format();
      for (let index = 0; index < cantons.length; index += 3) {
        const batch = await Promise.allSettled(
          cantons.slice(index, index + 3).map(canton => fetchRadarData(canton.id))
        );
        for (const response of batch) {
          if (response.status === 'rejected') {
            incomplete = true;
            continue;
          }
          const { data } = response.value;
          incomplete ||= Boolean(data.isFallback || data.scrapeWarning || data.date !== today);
          feeds.push({ ...data, announcedRadars: data.date === today ? data.announcedRadars : [] });
        }
      }
      setResult({ route, feeds, incomplete });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Izračun rute trenutno nije dostupan.');
    } finally {
      setLoading(false);
    }
  }

  const towns = result?.route.towns || [];
  const announced = result?.feeds.flatMap(feed => feed.announcedRadars.flatMap(radar => {
    const entries = radar.entries.filter(entry =>
      mentionsTown(entry.location, towns) || mentionsTown(entry.fullText, towns) ||
      mentionsTown(radar.station, towns) || towns.includes(radar.city)
    );
    return entries.length ? [{ ...radar, entries }] : [];
  })) || [];
  const stationary = result?.feeds.flatMap(feed => feed.stationaryRadars.filter(radar =>
    towns.includes(radar.city) ||
    mentionsTown([radar.title, radar.road, radar.locationDescription].join(' '), towns)
  )) || [];

  return (
    <section>
      <form className="route-form" onSubmit={search}>
        <label>Polazište
          <input required list="route-towns" placeholder="Bugojno" value={from}
            disabled={loading} onChange={event => setFrom(event.target.value)} />
        </label>
        <label>Odredište
          <input required list="route-towns" placeholder="Mostar" value={to}
            disabled={loading} onChange={event => setTo(event.target.value)} />
        </label>
        <button type="submit" disabled={loading}>Prikaži rutu</button>
        <datalist id="route-towns">
          {routeTowns.map(([name]) => <option key={name} value={name} />)}
        </datalist>
      </form>
      {loading && <p className="plain-state" role="status">Računanje rute i učitavanje radara…</p>}
      {error && <p className="status-warning" role="alert">{error}</p>}
      {result && (
        <div className="route-results" aria-live="polite">
          <h2>{towns[0]} → {towns[towns.length - 1]} · {result.route.kilometers} km</h2>
          <p>{towns.join(' → ')}</p>
          <p className="stationary-empty-note">
            Mjesta do 3 km od rute. Radari su povezani prema nazivu mjesta ili policijske stanice.
          </p>
          {result.incomplete && <p className="status-warning">Dio podataka o radarima je nedostupan ili iz rezervnog izvora.</p>}
          <h3>Najavljene kontrole</h3>
          <AnnouncedRadarList radars={announced} selectedCity={null} />
          <h3>Stacionarni radari</h3>
          <StationaryRadarList radars={stationary} selectedCity={null} />
          <p className="stationary-empty-note">
            Ruta © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap saradnici</a>
            {' · Mjesta: '}<a href="https://www.geonames.org/">GeoNames</a>
            {' ('}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>{')'}
          </p>
        </div>
      )}
    </section>
  );
}
