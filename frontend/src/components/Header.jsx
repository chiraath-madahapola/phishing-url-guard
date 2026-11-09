import React from 'react';
import { Shield, ShieldAlert, ShieldCheck, Activity, Terminal, Lock, Cpu, Database } from 'lucide-react';

export function Header({ activeTab, setActiveTab, backendHealth }) {
  const isHealthy = backendHealth?.status === 'healthy';

  return (
    <header style={{ marginBottom: '28px' }}>
      {/* Top Telemetry Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '10px 16px',
        background: 'rgba(15, 23, 42, 0.6)',
        borderRadius: '10px',
        border: '1px solid var(--border-subtle)',
        marginBottom: '20px',
        fontSize: '0.82rem'
      }}>
        {/* Left: System Status & Model Fingerprint */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span className={`status-dot ${isHealthy ? 'active' : 'warning'}`}></span>
            <span style={{ color: isHealthy ? 'var(--safe-green)' : 'var(--phish-red)', fontWeight: 600 }}>
              {isHealthy ? 'BACKEND ONLINE' : 'DISCONNECTED'}
            </span>
            <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
              (127.0.0.1:8000)
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <Lock size={14} style={{ color: 'var(--accent-cyan)' }} />
            <span>Zero-Network Offline Mode</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <Database size={14} style={{ color: '#A855F7' }} />
            <span>SHA-256 Tamper Guard:</span>
            <span className="mono-badge" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#C084FC' }}>
              {backendHealth?.model_sha256 ? `${backendHealth.model_sha256.substring(0, 10)}...` : 'ACTIVE'}
            </span>
          </div>
        </div>

        {/* Right: Academic Context */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
          <span style={{ color: "var(--accent-cyan)" }}>AI Cyber Defense Console</span>
          <span>•</span>
          <span>v1.0.0 (Hardened)</span>
        </div>
      </div>

      {/* Main Header Brand & Navigation */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(59, 130, 246, 0.2))',
            border: '1px solid var(--border-highlight)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px var(--accent-cyan-glow)'
          }}>
            <Shield size={26} style={{ color: 'var(--accent-cyan)' }} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 700, letterSpacing: '-0.5px', color: '#FFFFFF', margin: 0 }}>
                PHISHGUARD
              </h1>
              <span className="mono-badge" style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
                PROD v1.0
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0, marginTop: '2px' }}>
              Hardened Machine Learning Defense Platform for Malicious Phishing URL Inspection
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: '6px',
          background: 'rgba(15, 23, 42, 0.7)',
          padding: '4px',
          borderRadius: '10px',
          border: '1px solid var(--border-subtle)'
        }}>
          <button
            className={`nav-tab ${activeTab === 'scanner' ? 'active' : ''}`}
            onClick={() => setActiveTab('scanner')}
            type="button"
          >
            <Activity size={16} />
            Threat Scanner
          </button>

          <button
            className={`nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
            type="button"
          >
            <Cpu size={16} />
            Threat Intelligence
          </button>

          <button
            className={`nav-tab ${activeTab === 'defenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('defenses')}
            type="button"
          >
            <Terminal size={16} />
            Security Defences
          </button>
        </div>
      </div>
    </header>
  );
}
