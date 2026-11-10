import React from 'react';
import {
  PieChart,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  TrendingUp,
  Percent,
  ListFilter,
  CheckCircle,
  ExternalLink,
  History
} from 'lucide-react';

export function SessionStatsView({ stats, onRefresh, isLoading, onSelectRecentUrl }) {
  const total = stats?.total_scanned || 0;
  const phishCount = stats?.phishing_detected || 0;
  const safeCount = stats?.safe_detected || 0;
  const phishPct = stats?.phishing_percentage || 0;
  const safePct = total > 0 ? (100 - phishPct).toFixed(1) : 0;
  const avgConf = stats?.average_confidence || 0;
  const recentChecks = stats?.recent_checks || [];

  // Donut SVG calculations
  const size = 200;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const phishStroke = total > 0 ? (phishCount / total) * circumference : 0;
  const safeStroke = total > 0 ? (safeCount / total) * circumference : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Overview & Refresh */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              Session Threat Intelligence & Distribution
            </h2>
            <span className="mono-badge" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA' }}>
              GET /api/stats
            </span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0, marginTop: '2px' }}>
            Cumulative telemetry aggregate across all scans performed in this live server session.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw size={14} className={isLoading ? 'spin' : ''} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {/* KPI Highlight Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '16px'
      }}>
        {/* Metric 1 */}
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Evaluated</span>
            <ListFilter size={16} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFFFFF', fontFamily: 'var(--font-mono)' }}>
            {total}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            URLs processed this session
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--phish-red)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--phish-red)', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Phishing Neutralized</span>
            <ShieldAlert size={16} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--phish-red)', fontFamily: 'var(--font-mono)' }}>
            {phishCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {phishPct}% Detection Ratio
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid var(--safe-green)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--safe-green)', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Verified Safe</span>
            <ShieldCheck size={16} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--safe-green)', fontFamily: 'var(--font-mono)' }}>
            {safeCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {safePct}% Classified benign
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--accent-cyan)', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Mean Confidence</span>
            <Percent size={16} />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
            {avgConf.toFixed(1)}%
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Model probability certainty
          </div>
        </div>
      </div>

      {/* Main Visualization & Breakdown Row */}
      <div className="grid-2col">
        {/* Left: Donut Chart View */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#FFFFFF', alignSelf: 'flex-start', marginBottom: '20px' }}>
            Session Verdict Proportion
          </h3>

          <div style={{ position: 'relative', width: size, height: size }}>
            <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
              {/* Background ring */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth={strokeWidth}
              />

              {/* Safe segment */}
              {safeCount > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="var(--safe-green)"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${safeStroke} ${circumference}`}
                  strokeDashoffset={0}
                  style={{ transition: 'stroke-dasharray 0.8s ease' }}
                />
              )}

              {/* Phish segment */}
              {phishCount > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="var(--phish-red)"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${phishStroke} ${circumference}`}
                  strokeDashoffset={-safeStroke}
                  style={{ transition: 'stroke-dasharray 0.8s ease' }}
                />
              )}
            </svg>

            {/* Donut Center Display */}
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center'
            }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: '#FFFFFF' }}>
                {total}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Total Scans
              </span>
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: '24px', marginTop: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--safe-green)' }} />
              <span style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                Safe ({safeCount}) — <strong>{safePct}%</strong>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--phish-red)' }} />
              <span style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                Phishing ({phishCount}) — <strong>{phishPct}%</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Threat Ratio Bars & Rationale */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '16px' }}>
              Live Telemetry Insights
            </h3>

            <div style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Phishing Attack Ratio</span>
                <span style={{ color: 'var(--phish-red)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{phishPct}%</span>
              </div>
              <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${phishPct}%`, height: '100%', background: 'var(--phish-red)', transition: 'width 0.5s ease' }} />
              </div>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Benign Ratio</span>
                <span style={{ color: 'var(--safe-green)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{safePct}%</span>
              </div>
              <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${safePct}%`, height: '100%', background: 'var(--safe-green)', transition: 'width 0.5s ease' }} />
              </div>
            </div>

            <div style={{
              background: 'rgba(6, 182, 212, 0.06)',
              border: '1px solid rgba(6, 182, 212, 0.2)',
              borderRadius: '8px',
              padding: '14px',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
              marginTop: '16px'
            }}>
              <strong style={{ color: 'var(--accent-cyan)' }}>Zero-Network Integrity:</strong> All session statistics are tracked dynamically in server memory using thread-safe structures without storing sensitive client URLs to persistent cloud storage.
            </div>
          </div>
        </div>
      </div>

      {/* Recent Scans Audit Trail Table */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <History size={18} style={{ color: 'var(--accent-cyan)' }} />
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#FFFFFF', margin: 0 }}>
            Recent URL Checks Audit Trail
          </h3>
        </div>

        {recentChecks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 14px' }}>Time</th>
                  <th style={{ padding: '10px 14px' }}>Target URL</th>
                  <th style={{ padding: '10px 14px' }}>Verdict</th>
                  <th style={{ padding: '10px 14px' }}>Confidence</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentChecks.map((check, idx) => (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                      transition: 'background 0.15s'
                    }}
                  >
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                      {check.timestamp || 'N/A'}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: '#FFFFFF', maxWidth: '320px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {check.url}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span className="mono-badge" style={{
                        background: check.is_phishing ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                        color: check.is_phishing ? 'var(--phish-red)' : 'var(--safe-green)'
                      }}>
                        {check.is_phishing ? 'PHISHING' : 'SAFE'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: check.is_phishing ? 'var(--phish-red)' : 'var(--safe-green)', fontWeight: 600 }}>
                      {check.confidence ? `${check.confidence.toFixed(1)}%` : '—'}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                        onClick={() => onSelectRecentUrl(check.url)}
                      >
                        <span>Re-test</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            No scans recorded in this session yet. Run an evaluation from the Threat Scanner tab to populate history.
          </div>
        )}
      </div>
    </div>
  );
}
