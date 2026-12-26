import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { CacheMetadata } from '../services/radarService';

interface CacheInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  cacheInfo: CacheMetadata | null;
  onSimulateTomorrow: () => void;
  onClearCache: () => void;
}

export const CacheInspectorModal: React.FC<CacheInspectorModalProps> = ({
  isOpen,
  onClose,
  cacheInfo,
  onSimulateTomorrow,
  onClearCache
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const rawJson = cacheInfo ? JSON.stringify(cacheInfo, null, 2) : '—';

  const handleCopy = () => {
    navigator.clipboard.writeText(rawJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Keš">
        <div className="modal-header">
          <h3 className="modal-title">Keš</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Zatvori">
            <X size={18} />
          </button>
        </div>

        <div className="meta-grid">
          <div>
            <div className="meta-label">Datum</div>
            <div className="meta-value">{cacheInfo?.date || '—'}</div>
          </div>
          <div>
            <div className="meta-label">Status</div>
            <div className="meta-value">
              {cacheInfo ? (cacheInfo.isToday ? 'Danas' : 'Zastarjelo') : '—'}
            </div>
          </div>
          <div>
            <div className="meta-label">Starost</div>
            <div className="meta-value">
              {cacheInfo ? `${cacheInfo.ageInMinutes} min` : '—'}
            </div>
          </div>
          <div>
            <div className="meta-label">Kanton</div>
            <div className="meta-value">{cacheInfo?.cantonName || '—'}</div>
          </div>
        </div>

        <div style={{ marginBottom: '0.6rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="flat-btn" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Kopirano' : 'Kopiraj'}</span>
          </button>
        </div>

        <pre className="code-box">
          <code>{rawJson}</code>
        </pre>

        <div className="modal-btn-row">
          <button
            type="button"
            className="flat-btn flat-btn--danger"
            onClick={() => {
              onClearCache();
              onClose();
            }}
          >
            Isprazni keš
          </button>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="flat-btn"
              onClick={() => {
                onSimulateTomorrow();
                onClose();
              }}
            >
              Simuliraj sutra
            </button>
            <button type="button" className="flat-btn flat-btn--primary" onClick={onClose}>
              Zatvori
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
