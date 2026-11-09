import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { UrlInputForm } from './components/UrlInputForm';
import { VerdictCard } from './components/VerdictCard';
import { SignalsRadarChart } from './components/SignalsRadarChart';
import { SessionStatsView } from './components/SessionStatsView';
import { DefensesModal } from './components/DefensesModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AlertCircle, RefreshCw, Zap, ServerOff, Wifi } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

export function App() {
  const [activeTab, setActiveTab] = useState('scanner'); // 'scanner' | 'analytics' | 'defenses'
  const [url, setUrl] = useState('');
  const [applyNormalization, setApplyNormalization] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [scanStage, setScanStage] = useState('');
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [stats, setStats] = useState(null);
  const [backendHealth, setBackendHealth] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // Check backend health and model status
  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/health`);
      if (res.ok) {
        const data = await res.json();
        setBackendHealth(data);
      } else {
        setBackendHealth({ status: 'degraded' });
      }
    } catch {
      setBackendHealth({ status: 'offline' });
    }
  }, []);

  // Fetch session statistics (powers distribution gauge)
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/stats`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.warn('Failed to load session stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    fetchStats();
    // Periodic health check every 15 seconds
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, [checkHealth, fetchStats]);

  // Main evaluation handler calling POST /api/predict
  const handleAnalyze = async (targetUrl, normalizeFlag) => {
    setIsLoading(true);
    setApiError(null);
    setScanStage('Initializing lexical feature extractor...');

    try {
      // Small simulated stages for smooth cyber console aesthetic
      setTimeout(() => setScanStage('Normalizing Unicode confusables & homoglyphs...'), 150);
      setTimeout(() => setScanStage('Calculating 17 lexical academic signals...'), 350);
      setTimeout(() => setScanStage('Running production XGBoost inference...'), 550);

      const response = await fetch(`${API_BASE}/api/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          url: targetUrl,
          apply_normalization: normalizeFlag
        })
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle standardized backend error schema
        const errorMsg = data.message || `Server returned HTTP ${response.status}`;
        const errorDetails = data.details
          ? Array.isArray(data.details)
            ? data.details.join(', ')
            : JSON.stringify(data.details)
          : null;

        setApiError({
          code: data.code || `HTTP_${response.status}`,
          message: errorMsg,
          details: errorDetails
        });
        setResult(null);
      } else {
        setResult(data);
        // Refresh session stats to update distribution gauge dynamically
        fetchStats();
      }
    } catch (err) {
      setApiError({
        code: 'CONNECTION_FAILED',
        message: 'Could not connect to FastAPI backend microservice.',
        details: 'Ensure backend is running at http://127.0.0.1:8000 via "uvicorn app.main:app --port 8000"'
      });
      setResult(null);
    } finally {
      setIsLoading(false);
      setScanStage('');
    }
  };

  const handleReset = () => {
    setUrl('');
    setResult(null);
    setApiError(null);
  };

  const handleSelectRecentUrl = (recentUrl) => {
    setUrl(recentUrl);
    setActiveTab('scanner');
    handleAnalyze(recentUrl, applyNormalization);
  };

  return (
    <ErrorBoundary>
      <div className="app-container">
        {/* Header Navigation & System Telemetry */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          backendHealth={backendHealth}
        />

        {/* Global Backend Offline Banner if unreachable */}
        {backendHealth?.status === 'offline' && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid var(--border-danger)',
            borderRadius: '10px',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--phish-red)' }}>
              <ServerOff size={20} />
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                FastAPI Backend Microservice Offline (http://127.0.0.1:8000)
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Launch backend: <code style={{ color: '#FFFFFF', background: 'rgba(0,0,0,0.4)', padding: '2px 6px', borderRadius: '4px' }}>uvicorn app.main:app --reload</code>
            </div>
          </div>
        )}

        {/* Tab 1: Threat Scanner View */}
        {activeTab === 'scanner' && (
          <div>
            {/* Input Form with Pre-Submit Validation & Sample Presets */}
            <UrlInputForm
              url={url}
              setUrl={setUrl}
              onAnalyze={handleAnalyze}
              isLoading={isLoading}
              applyNormalization={applyNormalization}
              setApplyNormalization={setApplyNormalization}
              onReset={handleReset}
            />

            {/* Scanning Progress Banner */}
            {isLoading && (
              <div className="glass-panel" style={{
                padding: '24px',
                marginBottom: '24px',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div className="scanner-beam" />
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  color: 'var(--accent-cyan)',
                  fontSize: '0.94rem',
                  fontWeight: 600
                }}>
                  <Zap size={20} style={{ animation: 'spin 1.2s linear infinite' }} />
                  <span>{scanStage || 'Processing offline lexical evaluation...'}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Enforcing 3.0s hard threadpool timeout &amp; zero network lookups.
                </div>
              </div>
            )}

            {/* Standardized API Error Banner */}
            {apiError && (
              <div className="glass-panel" style={{
                padding: '20px',
                marginBottom: '24px',
                border: '1px solid var(--border-danger)',
                background: 'rgba(239, 68, 68, 0.08)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--phish-red)', marginBottom: '6px' }}>
                  <AlertCircle size={20} />
                  <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                    Error [{apiError.code}]: {apiError.message}
                  </span>
                </div>
                {apiError.details && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginLeft: '30px' }}>
                    {apiError.details}
                  </div>
                )}
              </div>
            )}

            {/* Verdict Card & Result Display */}
            {result && (
              <>
                <VerdictCard result={result} onReset={handleReset} />
                {/* Lexical Signals Radar Visualization */}
                <SignalsRadarChart signals={result.signals} />
              </>
            )}
          </div>
        )}

        {/* Tab 2: Threat Intel & Session Analytics */}
        {activeTab === 'analytics' && (
          <SessionStatsView
            stats={stats}
            onRefresh={fetchStats}
            isLoading={statsLoading}
            onSelectRecentUrl={handleSelectRecentUrl}
          />
        )}

        {/* Tab 3: Security Defences & Threat Model Explorer */}
        {activeTab === 'defenses' && (
          <DefensesModal backendHealth={backendHealth} />
        )}

        {/* Footer */}
        <footer style={{
          marginTop: '60px',
          textAlign: 'center',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '20px'
        }}>
          <div>Phishing URL Guard — Full-Stack Secure AI Application (COS30049 AI4Cyber)</div>
          <div style={{ marginTop: '4px' }}>
            Session 11, Group 1: Sarvesh Karthik, Jacob, Nithila • Swinburne University of Technology
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
