import React, { useState } from 'react';
import { Search, Shield, AlertCircle, X, Sparkles, Sliders, Zap } from 'lucide-react';

const SAMPLE_PRESETS = [
  {
    name: 'Safe: Education Portal',
    url: 'https://www.swinburne.edu.au/courses',
    type: 'safe'
  },
  {
    name: 'Safe: Google Search',
    url: 'https://www.google.com',
    type: 'safe'
  },
  {
    name: 'Phishing: IP & Suspicious TLD',
    url: 'http://192.168.1.1/paypa1-account-login.xyz',
    type: 'phishing'
  },
  {
    name: 'Phishing: Credential Lure',
    url: 'http://secure-login-account-update-banking-alert-portal.com/',
    type: 'phishing'
  },
  {
    name: 'Evasion: Cyrillic Homoglyph',
    url: 'http://portal-auth-alert.com/p\u0430yp\u0430l/l\u043eg\u0456n/v\u0435r\u0456fy',
    type: 'homoglyph'
  }
];

export function UrlInputForm({
  url,
  setUrl,
  onAnalyze,
  isLoading,
  applyNormalization,
  setApplyNormalization,
  onReset
}) {
  const [validationError, setValidationError] = useState('');

  const validateUrl = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Please enter a target URL string to evaluate.';
    }
    if (trimmed.length < 3) {
      return 'Target URL must be at least 3 characters long.';
    }
    if (trimmed.length > 2048) {
      return 'URL exceeds max allowed length of 2048 characters (DoS protection).';
    }
    return '';
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setUrl(val);
    if (validationError) {
      setValidationError(validateUrl(val));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = validateUrl(url);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError('');
    onAnalyze(url.trim(), applyNormalization);
  };

  const selectPreset = (presetUrl) => {
    setUrl(presetUrl);
    setValidationError('');
  };

  return (
    <div className="glass-panel" style={{ padding: '28px', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
      {/* Background Accent Lines */}
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '240px',
        height: '240px',
        background: 'radial-gradient(circle, rgba(6, 182, 212, 0.08) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      <form onSubmit={handleSubmit} noValidate>
        {/* Label & Normalization Toggle Row */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '12px'
        }}>
          <label htmlFor="url-input-field" style={{
            fontSize: '0.92rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Search size={16} style={{ color: 'var(--accent-cyan)' }} />
            <span>Target URL String to Scan</span>
          </label>

          {/* Adversarial Homoglyph Defense Toggle */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(30, 41, 59, 0.4)',
            padding: '4px 10px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)'
          }}>
            <Sliders size={14} style={{ color: applyNormalization ? 'var(--accent-cyan)' : 'var(--text-muted)' }} />
            <span style={{ fontSize: '0.8rem', color: applyNormalization ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              Homoglyph Shield
            </span>
            <label style={{ position: 'relative', display: 'inline-block', width: '36px', height: '20px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={applyNormalization}
                onChange={(e) => setApplyNormalization(e.target.checked)}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span style={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: applyNormalization ? 'var(--accent-cyan)' : '#334155',
                borderRadius: '20px',
                transition: '0.2s'
              }}>
                <span style={{
                  position: 'absolute',
                  height: '14px',
                  width: '14px',
                  left: applyNormalization ? '18px' : '3px',
                  bottom: '3px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '50%',
                  transition: '0.2s',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.4)'
                }}></span>
              </span>
            </label>
          </div>
        </div>

        {/* Search Bar Input Row */}
        <div style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          position: 'relative'
        }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              id="url-input-field"
              type="text"
              value={url}
              onChange={handleInputChange}
              placeholder="e.g. https://www.example.com or http://192.168.1.1/login.xyz"
              autoComplete="off"
              spellCheck="false"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '14px 44px 14px 16px',
                borderRadius: '10px',
                border: validationError ? '1px solid var(--phish-red)' : '1px solid rgba(255, 255, 255, 0.15)',
                background: 'var(--bg-input)',
                color: '#FFFFFF',
                fontSize: '0.96rem',
                fontFamily: 'var(--font-mono)',
                outline: 'none',
                boxShadow: validationError ? '0 0 10px rgba(239, 68, 68, 0.2)' : 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
            />

            {url && (
              <button
                type="button"
                onClick={() => { setUrl(''); setValidationError(''); onReset(); }}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Clear input"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isLoading || !url.trim()}
            style={{ minWidth: '150px', justifyContent: 'center' }}
          >
            {isLoading ? (
              <>
                <Zap size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <Shield size={18} />
                <span>Evaluate URL</span>
              </>
            )}
          </button>
        </div>

        {/* Inline Pre-Validation Error Message */}
        {validationError && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--phish-red)',
            fontSize: '0.84rem',
            marginTop: '10px'
          }}>
            <AlertCircle size={15} />
            <span>{validationError}</span>
          </div>
        )}

        {/* Quick Sample Presets */}
        <div style={{ marginTop: '18px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            marginBottom: '8px'
          }}>
            <Sparkles size={13} style={{ color: 'var(--accent-cyan)' }} />
            <span>Quick Attack Archetypes & Test Presets:</span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {SAMPLE_PRESETS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                className="preset-chip"
                onClick={() => selectPreset(p.url)}
                disabled={isLoading}
                style={{
                  borderColor: p.type === 'phishing'
                    ? 'rgba(239, 68, 68, 0.3)'
                    : p.type === 'homoglyph'
                    ? 'rgba(168, 85, 247, 0.4)'
                    : 'rgba(16, 185, 129, 0.3)'
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
