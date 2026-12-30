import { useState } from 'react';
import type { Canton, ScrapedRadarResponse } from '../data/fallbackData';
import { fetchAllCantonFeeds } from '../services/radarService';
import { mentionsTown, townsNearPoint } from '../services/routeService';
import { AnnouncedRadarList } from './AnnouncedRadarList';
import { StationaryRadarList } from './StationaryRadarList';

const RADII = [10, 25, 50] as const;

function geolocationErrorMessage(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return 'Pristup lokaciji je odbijen.';
    case err.POSITION_UNAVAILABLE:
      return 'Lokacija trenutno nije dostupna.';
    case err.TIMEOUT:
      return 'Isteklo je vrijeme za određivanje lokacije.';
    default:
      return 'Nije moguće odrediti lokaciju.';
  }
}

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Preglednik ne podržava geolokaciju.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 60000,
    });
  });
}

export function NearMeView({ cantons }: { cantons: Canton[] }) {
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [coords, setCoords] = useState<{ longitude: number; latitude: number } | null>(null);
  const [feedsState, setFeedsState] = useState<{
    feeds: ScrapedRadarResponse[];
    incomplete: boolean;
  } | null>(null);

  async function locate() {
    setError('');
    setLoading(true);
    try {
      const position = await getCurrentPosition();
      const nextCoords = {
        longitude: position.coords.longitude,
        latitude: position.coords.latitude,
      };
      setCoords(nextCoords);

      const loaded = await fetchAllCantonFeeds(cantons);
      setFeedsState(loaded);
    } catch (err) {
      if (err && typeof err === 'object' && 'code' in err) {
        setError(geolocationErrorMessage(err as GeolocationPositionError));
      } else {
        setError(err instanceof Error ? err.message : 'Greška pri određivanju lokacije.');
      }
    } finally {
      setLoading(false);
    }
  }

  const nearby = coords ? townsNearPoint(coords.longitude, coords.latitude, radiusKm) : [];
  const townNames = nearby.map(t => t.name);

  const announced = feedsState?.feeds.flatMap(feed => feed.announcedRadars.flatMap(radar => {
    const entries = radar.entries.filter(entry =>
      mentionsTown(entry.location, townNames) || mentionsTown(entry.fullText, townNames) ||
      mentionsTown(radar.station, townNames) || townNames.includes(radar.city)
    );
    return entries.length ? [{ ...radar, entries }] : [];
  })) || [];

  const stationary = feedsState?.feeds.flatMap(feed => feed.stationaryRadars.filter(radar =>
    townNames.includes(radar.city) ||
    mentionsTown([radar.title, radar.road, radar.locationDescription].join(' '), townNames)
  )) || [];

  const closest = nearby[0];

  return (
    <section>
      <div className="near-controls">
        <div className="near-radii" role="group" aria-label="Radijus">
          {RADII.map(r => (
            <button
              key={r}
              type="button"
              className={`near-radius-btn${radiusKm === r ? ' active' : ''}`}
              aria-pressed={radiusKm === r}
              onClick={() => setRadiusKm(r)}
            >
              {r} km
            </button>
          ))}
        </div>
        <button type="button" className="near-locate-btn" onClick={locate} disabled={loading}>
          {coords ? 'Osvježi lokaciju' : 'Pronađi radare'}
        </button>
      </div>

      {loading && <p className="plain-state" role="status">Traženje lokacije i učitavanje radara…</p>}
      {error && <p className="status-warning" role="alert">{error}</p>}

      {coords && feedsState && !loading && (
        <div className="route-results" aria-live="polite">
          {closest ? (
            <>
              <h2>{closest.name} ({closest.distanceKm} km) · do {radiusKm} km</h2>
              <p>{townNames.join(', ')}</p>
            </>
          ) : (
            <p className="plain-state">Nema naselja u krugu od {radiusKm} km.</p>
          )}
          {feedsState.incomplete && (
            <p className="status-warning">Dio podataka o radarima je nedostupan ili iz rezervnog izvora.</p>
          )}
          {closest && (
            <>
              <h3>Najavljene kontrole</h3>
              <AnnouncedRadarList radars={announced} selectedCity={null} />
              <h3>Stacionarni radari</h3>
              <StationaryRadarList radars={stationary} selectedCity={null} />
            </>
          )}
        </div>
      )}
    </section>
  );
}
