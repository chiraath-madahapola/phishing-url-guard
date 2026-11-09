import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Hash,
  ArrowRight,
  ExternalLink,
  RotateCcw
} from 'lucide-react';

export function VerdictCard({ result, onReset }) {
  if (!result) return null;

  const isPhish = result.is_phishing;
  const confidence = result.confidence || 0;
  const reasons = result.reasons || [];
  const homoglyphs = result.homoglyphs_detected || [];
  const hasHomoglyphs = homoglyphs.length > 0;

  return (
    <div className="glass-panel" style={{
      padding: '30px',
      marginBottom: '24px',
      border: isPhish ? '1px solid var(--border-danger)' : '1px solid var(--border-success)',
      boxShadow: isPhish ? '0 8px 30px var(--phish-red-glow)' : '0 8px 30px var(--safe-green-glow)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Top Banner Status Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        paddingBottom: '20px',
        borderBottom: '1px solid var(--border-subtle)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '12px',
            background: isPhish ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
            border: isPhish ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {isPhish ? (
              <ShieldAlert size={30} style={{ color: 'var(--phish-red)' }} />
            ) : (
              <ShieldCheck size={30} style={{ color: 'var(--safe-green)' }} />
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{
                fontSize: '1.4rem',
                fontWeight: 800,
                letterSpacing: '0.5px',
                color: isPhish ? 'var(--phish-red)' : 'var(--safe-green)'
              }}>
                {isPhish ? 'MALICIOUS PHISHING DETECTED' : 'LEGITIMATE SAFE DOMAIN'}
              </span>
              <span className="mono-badge" style={{
                background: isPhish ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: isPhish ? 'var(--phish-red)' : 'var(--safe-green)'
              }}>
                {result.risk_level} Risk
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', margin: 0, marginTop: '2px' }}>
              {isPhish
                ? 'High-risk lexical signatures indicative of deceptive credential harvest.'
                : 'Structure adheres to trusted academic and production web domain heuristics.'}
            </p>
          </div>
        </div>

        {/* Confidence Meter Badge */}
        <div style={{
          background: 'rgba(15, 23, 42, 0.8)',
          padding: '10px 18px',
          borderRadius: '10px',
          border: '1px solid var(--border-subtle)',
          textAlign: 'right'
        }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Model Confidence
          </div>
          <div style={{
            fontSize: '1.5rem',
            fontWeight: 800,
            fontFamily: 'var(--font-mono)',
            color: isPhish ? 'var(--phish-red)' : 'var(--safe-green)'
          }}>
            {confidence.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Confidence Progress Bar */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          marginBottom: '6px'
        }}>
          <span>Decision Certainty</span>
          <span style={{ fontFamily: 'var(--font-mono)' }}>{confidence.toFixed(1)}% Calibrated Probability</span>
        </div>
        <div style={{
          width: '100%',
          height: '8px',
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '4px',
          overflow: 'hidden'
        }}>
          <div style={{
            width: `${Math.min(100, Math.max(5, confidence))}%`,
            height: '100%',
            background: isPhish
              ? 'linear-gradient(90deg, #F87171, #EF4444)'
              : 'linear-gradient(90deg, #34D399, #10B981)',
            borderRadius: '4px',
            transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
          }} />
        </div>
      </div>

      {/* Evaluated URL Display */}
      <div style={{
        background: 'rgba(10, 15, 29, 0.7)',
        padding: '14px 18px',
        borderRadius: '10px',
        border: '1px solid var(--border-subtle)',
        marginBottom: '20px'
      }}>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
          EVALUATED URL STRING
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.92rem',
          wordBreak: 'break-all',
          color: '#FFFFFF'
        }}>
          {result.url}
        </div>
      </div>

      {/* Adversarial Homoglyph Evasion Defence Alert Box */}
      {hasHomoglyphs && (
        <div style={{
          background: 'rgba(168, 85, 247, 0.1)',
          border: '1px solid rgba(168, 85, 247, 0.4)',
          borderRadius: '10px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#C084FC',
            fontWeight: 600,
            fontSize: '0.9rem',
            marginBottom: '8px'
          }}>
            <AlertTriangle size={18} />
            <span>Adversarial Evasion Neutralized: Homoglyph Attack Disarmed!</span>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, marginBottom: '10px' }}>
            The target URL disguised characters using cross-script look-alikes. Our normalizer decomposed and converted them to standard ASCII Latin prior to feature extraction:
          </p>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(15, 23, 42, 0.8)',
            padding: '10px 14px',
            borderRadius: '8px',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.84rem',
            flexWrap: 'wrap'
          }}>
            <span style={{ color: 'var(--phish-red)' }}>Raw: {result.url}</span>
            <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
            <span style={{ color: 'var(--safe-green)' }}>Normalized: {result.normalized_url}</span>
          </div>

          <div style={{ marginTop: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {homoglyphs.map((glyph, idx) => (
              <span key={idx} className="mono-badge" style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#E9D5FF' }}>
                {glyph}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Diagnostic Signals & Reasons */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <CheckCircle2 size={16} style={{ color: 'var(--accent-cyan)' }} />
          <span>Diagnostic Indicators & Reasons</span>
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {reasons.length > 0 ? (
            reasons.map((reason, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                background: isPhish ? 'rgba(239, 68, 68, 0.05)' : 'rgba(16, 185, 129, 0.05)',
                border: '1px solid var(--border-subtle)',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '0.86rem'
              }}>
                {isPhish ? (
                  <AlertCircle size={16} style={{ color: 'var(--phish-red)', marginTop: '2px', flexShrink: 0 }} />
                ) : (
                  <CheckCircle2 size={16} style={{ color: 'var(--safe-green)', marginTop: '2px', flexShrink: 0 }} />
                )}
                <span style={{ color: 'var(--text-primary)' }}>{reason}</span>
              </div>
            ))
          ) : (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              Standard domain heuristic evaluation.
            </div>
          )}
        </div>
      </div>

      {/* Footer Metrics & Actions */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        paddingTop: '16px',
        borderTop: '1px solid var(--border-subtle)',
        fontSize: '0.8rem',
        color: 'var(--text-muted)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Clock size={14} style={{ color: 'var(--accent-cyan)' }} />
            <span>Inference Latency: </span>
            <span style={{ color: '#FFFFFF', fontFamily: 'var(--font-mono)' }}>
              {result.latency_ms?.toFixed(2) || '< 2.0'} ms
            </span>
          </div>

          <div>
            <span>Defence Normalization: </span>
            <span style={{ color: result.defense_applied ? 'var(--safe-green)' : 'var(--text-muted)', fontWeight: 600 }}>
              {result.defense_applied ? 'ACTIVE' : 'BYPASS'}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={onReset}
        >
          <RotateCcw size={14} />
          <span>Scan Another URL</span>
        </button>
      </div>
    </div>
  );
}
