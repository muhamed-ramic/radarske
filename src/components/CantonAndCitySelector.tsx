import React from 'react';
import { Canton, TARGET_CITIES } from '../data/fallbackData';

interface CantonAndCitySelectorProps {
  cantons: Canton[];
  selectedCanton: string;
  onSelectCanton: (id: string) => void;
  activeTab: 'announced' | 'stationary';
  onSelectTab: (tab: 'announced' | 'stationary') => void;
  selectedCity: string | null;
  onSelectCity: (city: string | null) => void;
  showCityFilter: boolean;
}

export const CantonAndCitySelector: React.FC<CantonAndCitySelectorProps> = ({
  cantons,
  selectedCanton,
  onSelectCanton,
  activeTab,
  onSelectTab,
  selectedCity,
  onSelectCity,
  showCityFilter
}) => {
  return (
    <section className="controls" aria-label="Filteri">
      <div className="canton-row">
        <select
          className="canton-select"
          value={selectedCanton}
          onChange={(e) => onSelectCanton(e.target.value)}
          aria-label="Kanton"
        >
          {cantons.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="tabs-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'announced'}
          className={`tab-link ${activeTab === 'announced' ? 'active' : ''}`}
          onClick={() => onSelectTab('announced')}
        >
          Najavljene
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stationary'}
          className={`tab-link ${activeTab === 'stationary' ? 'active' : ''}`}
          onClick={() => onSelectTab('stationary')}
        >
          Stacionarni
        </button>
      </div>

      {showCityFilter && (
        <nav className="city-filter-row" aria-label="Gradovi">
          <button
            type="button"
            className={`city-link ${selectedCity === null ? 'active' : ''}`}
            onClick={() => onSelectCity(null)}
          >
            Svi
          </button>
          {TARGET_CITIES.map((city) => (
            <button
              key={city}
              type="button"
              className={`city-link ${selectedCity === city ? 'active' : ''}`}
              onClick={() => onSelectCity(city)}
            >
              {city}
            </button>
          ))}
        </nav>
      )}
    </section>
  );
};
