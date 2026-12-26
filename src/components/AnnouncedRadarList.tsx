import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AnnouncedRadar, RadarEntry } from '../data/fallbackData';

interface AnnouncedRadarListProps {
  radars: AnnouncedRadar[];
  selectedCity: string | null;
}

interface ParsedRow {
  timeFrom: string;
  timeTo: string;
  location: string;
  hasTime: boolean;
}

const toMinutes = (time: string): number | null => {
  const match = time.trim().match(/(\d{1,2})(?:[:.](\d{1,2}))?/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
};

const getNowMinutes = (): number => {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
};

const isTimeSlotActive = (timeFrom: string, timeTo: string): boolean => {
  const from = toMinutes(timeFrom);
  const to = toMinutes(timeTo);
  if (from === null || to === null) return false;
  const current = getNowMinutes();
  if (to < from) {
    return current >= from || current <= to;
  }
  return current >= from && current <= to;
};

const isTimeSlotPast = (timeFrom: string, timeTo: string): boolean => {
  const from = toMinutes(timeFrom);
  const to = toMinutes(timeTo);
  if (from === null || to === null) return false;
  if (to < from) return false;
  return getNowMinutes() > to;
};

const normalizeTime = (value: string): string => value.trim().replace('.', ':');

const cleanSegment = (raw: string): string =>
  raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const parseEntryRows = (entry: RadarEntry): ParsedRow[] => {
  const source = entry.fullText || `${entry.timeFrom} do ${entry.timeTo} ${entry.location}`;
  const segments = source
    .replace(/(<\/p>|<\/div>|<p>)/gi, ' ')
    .split(/<br\s*\/>/gi)
    .map(cleanSegment)
    .filter(Boolean);

  const timePrefixRegex =
    /^(\d{1,2}[:.]\d{2})\s*(?:do|-|–)\s*(\d{1,2}[:.]\d{2})\s*(?:sati|h)?\s*[:\-–]?\s*(.*)$/i;

  return segments.map((segment) => {
    const match = segment.match(timePrefixRegex);
    if (match) {
      return {
        timeFrom: normalizeTime(match[1]),
        timeTo: normalizeTime(match[2]),
        location: match[3].trim() || segment,
        hasTime: true
      };
    }

    if (segments.length === 1 && entry.timeFrom && entry.timeTo) {
      return {
        timeFrom: normalizeTime(entry.timeFrom),
        timeTo: normalizeTime(entry.timeTo),
        location: segment,
        hasTime: true
      };
    }

    return {
      timeFrom: '',
      timeTo: '',
      location: segment,
      hasTime: false
    };
  });
};

export const AnnouncedRadarList: React.FC<AnnouncedRadarListProps> = ({
  radars,
  selectedCity
}) => {
  const filteredRadars = selectedCity
    ? radars.filter((r) => r.city.toLowerCase().includes(selectedCity.toLowerCase()))
    : radars;

  if (filteredRadars.length === 0) {
    return <p className="plain-state">Nema najavljenih kontrola.</p>;
  }

  return (
    <div className="station-sections">
      {filteredRadars.map((radar) => {
        const rows = radar.entries.flatMap(parseEntryRows);

        return (
          <section key={radar.id || radar.station} className="station-section">
            <h2 className="station-heading">{radar.station}</h2>

            {rows.length > 0 ? (
              <ul className="radar-table">
                {rows.map((row, idx) => {
                  const activeNow = row.hasTime && isTimeSlotActive(row.timeFrom, row.timeTo);
                  const pastSlot = row.hasTime && !activeNow && isTimeSlotPast(row.timeFrom, row.timeTo);
                  const rowClass = `radar-row${activeNow ? ' radar-row--active' : pastSlot ? ' radar-row--past' : ''}`;
                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${row.location}, ${radar.city}, BiH`
                  )}`;

                  return (
                    <li key={idx}>
                      <a
                        className={rowClass}
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="radar-time">
                          {activeNow && <span className="now-dot" aria-hidden="true" />}
                          {row.hasTime ? `${row.timeFrom}–${row.timeTo}` : '—'}
                        </span>
                        <span className="radar-location">{row.location}</span>
                        <ArrowUpRight size={14} className="radar-arrow" aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="stationary-empty-note">Lokacije nisu navedene.</p>
            )}
          </section>
        );
      })}
    </div>
  );
};
