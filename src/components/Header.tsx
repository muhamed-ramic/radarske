import React from 'react';
import { RefreshCw } from 'lucide-react';

interface HeaderProps {
  loading: boolean;
  onRefresh: () => void;
}

export const Header: React.FC<HeaderProps> = ({ loading, onRefresh }) => {
  const rawDate = new Date().toLocaleDateString('bs-BA', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });
  const todayFormatted = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <h1 className="site-title">Radarske kontrole</h1>
        <div className="header-right">
          <span className="header-date">{todayFormatted}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Osvježi podatke"
            title="Osvježi podatke"
          >
            <RefreshCw size={15} className={loading ? 'is-spinning' : undefined} />
          </button>
        </div>
      </div>
    </header>
  );
};
