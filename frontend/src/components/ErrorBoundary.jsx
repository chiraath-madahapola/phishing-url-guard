import React from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('PhishGuard UI Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '400px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '540px',
            padding: '36px',
            textAlign: 'center',
            border: '1px solid var(--border-danger)',
            boxShadow: '0 8px 32px var(--phish-red-glow)'
          }}>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px auto'
            }}>
              <AlertOctagon size={32} style={{ color: 'var(--phish-red)' }} />
            </div>

            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '10px' }}>
              Interface Exception Intercepted
            </h2>

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              The application encountered an unexpected client error. The core backend microservice remains protected and responsive.
            </p>

            <div style={{
              background: 'rgba(10, 15, 29, 0.7)',
              padding: '12px',
              borderRadius: '8px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              color: 'var(--phish-red)',
              marginBottom: '24px',
              textAlign: 'left',
              wordBreak: 'break-all'
            }}>
              {this.state.error?.message || 'Unknown runtime error'}
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => window.location.reload()}
              style={{ justifyContent: 'center' }}
            >
              <RotateCcw size={16} />
              <span>Reset & Reload Console</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
