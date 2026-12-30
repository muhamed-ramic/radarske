import { useState, useEffect } from 'react';
import { RouteSearch } from './components/RouteSearch';
import { NearMeView } from './components/NearMeView';
import { Header } from './components/Header';
import { CantonAndCitySelector } from './components/CantonAndCitySelector';
import { AnnouncedRadarList } from './components/AnnouncedRadarList';
import { StationaryRadarList } from './components/StationaryRadarList';
import { CacheInspectorModal } from './components/CacheInspectorModal';
import {
  fetchRadarData,
  getCachedRadarData,
  clearRadarCache,
  simulateNextDayInCache,
  CacheMetadata
} from './services/radarService';
import { ScrapedRadarResponse, DEFAULT_CANTONS } from './data/fallbackData';

export function App() {
  const [browseMode, setBrowseMode] = useState<'canton' | 'route' | 'near'>('canton');
  const [selectedCanton, setSelectedCanton] = useState<string>('93');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'announced' | 'stationary'>('announced');
  const [radarData, setRadarData] = useState<ScrapedRadarResponse | null>(null);
  const [cacheInfo, setCacheInfo] = useState<CacheMetadata | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [warning, setWarning] = useState<string | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);

  const loadData = async (cantonId: string, force: boolean = false) => {
    setLoading(true);
    setWarning(null);
    try {
      const result = await fetchRadarData(cantonId, force);
      setRadarData(result.data);
      setCacheInfo(result.cacheInfo);

      if (result.data.isFallback) {
        setWarning(result.data.scrapeWarning || 'Prikazuju se rezervni podaci.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Greška pri preuzimanju podataka.';
      setWarning(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedCanton, false);
  }, [selectedCanton]);

  const handleSelectCanton = (id: string) => {
    setSelectedCanton(id);
    setSelectedCity(null);
  };

  const handleForceRefresh = () => {
    loadData(selectedCanton, true);
  };

  const handleSimulateTomorrow = () => {
    simulateNextDayInCache();
    const updated = getCachedRadarData(selectedCanton);
    setCacheInfo(updated);
    setTimeout(() => {
      loadData(selectedCanton, false);
    }, 300);
  };

  const handleClearCache = () => {
    clearRadarCache();
    setCacheInfo(null);
    loadData(selectedCanton, true);
  };

  const availableCantons = radarData?.availableCantons || DEFAULT_CANTONS;
  const showCityFilter = selectedCanton === '93';

  return (
    <div className="page-shell">
      <Header loading={loading} onRefresh={handleForceRefresh} />

      <main className="container page-main">
        <nav className="tabs-bar browse-modes" aria-label="Način pretrage">
          <button type="button" className={`tab-link${browseMode === 'canton' ? ' active' : ''}`}
            aria-pressed={browseMode === 'canton'} onClick={() => setBrowseMode('canton')}>Po kantonu</button>
          <button type="button" className={`tab-link${browseMode === 'route' ? ' active' : ''}`}
            aria-pressed={browseMode === 'route'} onClick={() => setBrowseMode('route')}>Po ruti</button>
          <button type="button" className={`tab-link${browseMode === 'near' ? ' active' : ''}`}
            aria-pressed={browseMode === 'near'} onClick={() => setBrowseMode('near')}>U blizini</button>
        </nav>
        <div hidden={browseMode !== 'route'}>
          <RouteSearch cantons={availableCantons} />
        </div>
        <div hidden={browseMode !== 'near'}>
          <NearMeView cantons={availableCantons} />
        </div>
        <div hidden={browseMode !== 'canton'}>
          {warning && (
            <div className="status-warning" role="alert">
              <span>{warning}</span>
              <button type="button" className="status-dismiss" onClick={() => setWarning(null)}>
                Zatvori
              </button>
            </div>
          )}

          <CantonAndCitySelector
            cantons={availableCantons}
            selectedCanton={selectedCanton}
            onSelectCanton={handleSelectCanton}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            showCityFilter={showCityFilter}
          />

          {loading ? (
            <p className="plain-state">Učitavanje…</p>
          ) : activeTab === 'announced' ? (
            <AnnouncedRadarList
              radars={radarData?.announcedRadars || []}
              selectedCity={selectedCity}
            />
          ) : (
            <StationaryRadarList
              radars={radarData?.stationaryRadars || []}
              selectedCity={selectedCity}
            />
          )}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-source">
            Izvor:{' '}
            <a href="https://bihamk.ba/spi/radari" target="_blank" rel="noopener noreferrer">
              bihamk.ba/spi/radari
            </a>
          </span>
          <button
            type="button"
            className="footer-link"
            onClick={() => setIsInspectorOpen(true)}
          >
            Keš
          </button>
        </div>
      </footer>

      <CacheInspectorModal
        isOpen={isInspectorOpen}
        onClose={() => setIsInspectorOpen(false)}
        cacheInfo={cacheInfo}
        onSimulateTomorrow={handleSimulateTomorrow}
        onClearCache={handleClearCache}
      />
    </div>
  );
}

export default App;
