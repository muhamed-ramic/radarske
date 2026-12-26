import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { StationaryRadar } from '../data/fallbackData';

interface StationaryRadarListProps {
  radars: StationaryRadar[];
  selectedCity: string | null;
}

export const StationaryRadarList: React.FC<StationaryRadarListProps> = ({
  radars,
  selectedCity
}) => {
  const filtered = selectedCity
    ? radars.filter((r) => r.city.toLowerCase().includes(selectedCity.toLowerCase()))
    : radars;

  if (filtered.length === 0) {
    return <p className="plain-state">Nema stacionarnih radara.</p>;
  }

  return (
    <ul className="radar-table">
      {filtered.map((radar, idx) => {
        const label = radar.locationDescription || radar.title;
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${label}, ${radar.city}, BiH`
        )}`;

        return (
          <li key={radar.id || idx}>
            <a
              className="stationary-row"
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="stationary-road">{radar.road}</span>
              <span className="stationary-location">{label}</span>
              <span className="stationary-city">{radar.city}</span>
              <span className="stationary-limit">
                {typeof radar.speedLimit === 'number' ? radar.speedLimit : ''}
              </span>
              <ArrowUpRight size={14} className="radar-arrow" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
};
