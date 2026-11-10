import React, { useState } from 'react';
import { Radar, BarChart2, Info, CheckCircle, AlertTriangle } from 'lucide-react';

const SIGNAL_METRICS = [
  { key: 'entropy', label: 'Entropy (Complexity)', max: 6.0, desc: 'Shannon character entropy; high entropy indicates algorithmic obfuscation.' },
  { key: 'url_length', label: 'URL Length', max: 120, desc: 'Total character length of the URL; phishing URLs frequently exceed 65 chars.' },
  { key: 'host_length', label: 'Host Length', max: 50, desc: 'Length of the hostname component.' },
  { key: 'digit_ratio', label: 'Digit Ratio', max: 0.4, desc: 'Fraction of numeric digits, typical of disposable machine-generated hashes.' },
  { key: 'dash_count', label: 'Hyphen Density', max: 5, desc: 'Frequency of hyphens used to fabricate brand spoofing sub-paths.' },
  { key: 'subdomain_count', label: 'Subdomains', max: 4, desc: 'Depth of nested subdomains masking the origin host.' },
  { key: 'suspicious_tld', label: 'Risky TLD Flag', max: 1, desc: 'Registered under known high-abuse top level domains (.xyz, .tk, .top).' },
  { key: 'uses_ip', label: 'Direct IP Flag', max: 1, desc: 'Direct IP address hostname instead of registered DNS name.' },
  { key: 'has_sensitive_words', label: 'Credential Lures', max: 1, desc: 'Embeds social engineering keywords (login, verify, banking, account).' }
];

export function SignalsRadarChart({ signals }) {
  const [viewMode, setViewMode] = useState('radar'); // 'radar' | 'bars'
  const [hoveredMetric, setHoveredMetric] = useState(null);

  if (!signals) return null;

  // Radar geometry calculations
  const size = 320;
  const center = size / 2;
  const radius = center - 45;
  const totalAxes = SIGNAL_METRICS.length;
  const angleStep = (Math.PI * 2) / totalAxes;

  // Compute coordinates for a given axis index and normalized value (0.0 to 1.0)
  const getCoordinates = (index, value) => {
    const angle = index * angleStep - Math.PI / 2; // Start from 12 o'clock
    const r = radius * Math.min(1.0, Math.max(0.05, value));
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle)
    };
  };

  // Build the polygon points for current scan signals
  const polygonPoints = SIGNAL_METRICS.map((metric, i) => {
    const rawVal = signals[metric.key] ?? 0;
    const normalizedVal = Math.min(1.0, rawVal / metric.max);
    const coords = getCoordinates(i, normalizedVal);
    return `${coords.x},${coords.y}`;
  }).join(' ');

  // Concentric polygon background levels (25%, 50%, 75%, 100%)
  const levels = [0.25, 0.5, 0.75, 1.0];

  return (
    <div className="glass-panel" style={{ padding: '26px', marginBottom: '24px' }}>
      {/* Header & Toggle */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '20px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFFFFF' }}>
              Lexical Structural Risk Profile
            </span>
            <span className="mono-badge" style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
              17 Lexical Signals
            </span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, marginTop: '2px' }}>
            Multi-dimensional radar vector calculated strictly from offline lexical signals (Ma et al. 2009).
          </p>
        </div>

        <div style={{
          display: 'flex',
          gap: '4px',
          background: 'rgba(15, 23, 42, 0.8)',
          padding: '3px',
          borderRadius: '8px',
          border: '1px solid var(--border-subtle)'
        }}>
          <button
            type="button"
            className="nav-tab"
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            onClick={() => setViewMode('radar')}
          >
            <Radar size={14} style={{ color: viewMode === 'radar' ? 'var(--accent-cyan)' : 'inherit' }} />
            <span>Radar Polar</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            onClick={() => setViewMode('bars')}
          >
            <BarChart2 size={14} style={{ color: viewMode === 'bars' ? 'var(--accent-cyan)' : 'inherit' }} />
            <span>Signal Bars</span>
          </button>
        </div>
      </div>

      {/* Chart Render Area */}
      {viewMode === 'radar' ? (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexDirection: 'column',
          position: 'relative'
        }}>
          <svg width={size} height={size} style={{ overflow: 'visible', filter: 'drop-shadow(0 0 10px rgba(6, 182, 212, 0.15))' }}>
            {/* Concentric grid webs */}
            {levels.map((lvl, lIdx) => {
              const gridPts = SIGNAL_METRICS.map((_, i) => {
                const c = getCoordinates(i, lvl);
                return `${c.x},${c.y}`;
              }).join(' ');
              return (
                <polygon
                  key={lIdx}
                  points={gridPts}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="1"
                  strokeDasharray={lvl === 1.0 ? 'none' : '3 3'}
                />
              );
            })}

            {/* Radiant Axis Lines & Outer Labels */}
            {SIGNAL_METRICS.map((metric, i) => {
              const outer = getCoordinates(i, 1.0);
              const labelCoords = getCoordinates(i, 1.18);
              const isHovered = hoveredMetric === metric.key;

              return (
                <g key={i}>
                  <line
                    x1={center}
                    y1={center}
                    x2={outer.x}
                    y2={outer.y}
                    stroke={isHovered ? 'var(--accent-cyan)' : 'rgba(255, 255, 255, 0.12)'}
                    strokeWidth={isHovered ? '1.5' : '1'}
                  />
                  <text
                    x={labelCoords.x}
                    y={labelCoords.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isHovered ? 'var(--accent-cyan)' : 'var(--text-secondary)'}
                    fontSize="9.5"
                    fontFamily="var(--font-mono)"
                    fontWeight={isHovered ? '700' : '400'}
                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={() => setHoveredMetric(metric.key)}
                    onMouseLeave={() => setHoveredMetric(null)}
                  >
                    {metric.label.split(' ')[0]}
                  </text>
                </g>
              );
            })}

            {/* Filled Radar Polygon */}
            <polygon
              points={polygonPoints}
              fill="rgba(6, 182, 212, 0.25)"
              stroke="var(--accent-cyan)"
              strokeWidth="2.5"
              style={{ transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)' }}
            />

            {/* Vertex Glowing Dots */}
            {SIGNAL_METRICS.map((metric, i) => {
              const rawVal = signals[metric.key] ?? 0;
              const normalizedVal = Math.min(1.0, rawVal / metric.max);
              const coords = getCoordinates(i, normalizedVal);
              const isHovered = hoveredMetric === metric.key;

              return (
                <circle
                  key={i}
                  cx={coords.x}
                  cy={coords.y}
                  r={isHovered ? 6 : 4}
                  fill={isHovered ? '#FFFFFF' : 'var(--accent-cyan)'}
                  stroke="#080B11"
                  strokeWidth="2"
                  style={{ cursor: 'pointer', transition: 'r 0.2s' }}
                  onMouseEnter={() => setHoveredMetric(metric.key)}
                  onMouseLeave={() => setHoveredMetric(null)}
                />
              );
            })}
          </svg>

          {/* Interactive Metric Detail Pill */}
          <div style={{
            marginTop: '16px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center'
          }}>
            {hoveredMetric ? (
              (() => {
                const item = SIGNAL_METRICS.find(m => m.key === hoveredMetric);
                const rawVal = signals[item.key] ?? 0;
                return (
                  <div style={{
                    background: 'rgba(6, 182, 212, 0.1)',
                    border: '1px solid rgba(6, 182, 212, 0.3)',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    color: '#FFFFFF'
                  }}>
                    <strong style={{ color: 'var(--accent-cyan)' }}>{item.label}:</strong>{' '}
                    <span style={{ fontFamily: 'var(--font-mono)' }}>
                      {typeof rawVal === 'number' && rawVal % 1 !== 0 ? rawVal.toFixed(2) : rawVal}
                    </span>{' '}
                    — {item.desc}
                  </div>
                );
              })()
            ) : (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Hover over any axis or dot on the radar web to inspect signal values & academic rationale.
              </span>
            )}
          </div>
        </div>
      ) : (
        /* Detailed Bar / Gauge View */
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '14px'
        }}>
          {SIGNAL_METRICS.map((metric, i) => {
            const rawVal = signals[metric.key] ?? 0;
            const pct = Math.min(100, Math.round((rawVal / metric.max) * 100));
            const isHighRisk = pct > 60;

            return (
              <div
                key={i}
                style={{
                  background: 'rgba(10, 15, 29, 0.6)',
                  border: '1px solid var(--border-subtle)',
                  padding: '12px 16px',
                  borderRadius: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {metric.label}
                  </span>
                  <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    color: isHighRisk ? 'var(--phish-red)' : 'var(--accent-cyan)'
                  }}>
                    {typeof rawVal === 'number' && rawVal % 1 !== 0 ? rawVal.toFixed(2) : rawVal}
                  </span>
                </div>

                <div style={{
                  width: '100%',
                  height: '6px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '3px',
                  overflow: 'hidden',
                  marginBottom: '6px'
                }}>
                  <div style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: isHighRisk ? 'var(--phish-red)' : 'var(--accent-cyan)',
                    borderRadius: '3px',
                    transition: 'width 0.5s ease'
                  }} />
                </div>

                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: 0 }}>
                  {metric.desc}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
