'use client'
import { useState } from 'react'
import { SYMBOLS, DISCLAIMER } from '@/lib/constants'

export default function SettingsPage() {
  const [balance,       setBalance]       = useState('10000')
  const [risk,          setRisk]          = useState('1')
  const [newsFilter,    setNewsFilter]    = useState(true)
  const [autocalc,      setAutocalc]      = useState(true)
  const [notifications, setNotifications] = useState(false)
  const [saved,         setSaved]         = useState(false)
  const [apiUrl,        setApiUrl]        = useState('http://localhost:8000')

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const toggleSx = (on: boolean): React.CSSProperties => ({
    width: 46, height: 26, borderRadius: 13, cursor: 'pointer', position: 'relative',
    background: on ? 'linear-gradient(135deg,#00a8ff,#0057ff)' : 'rgba(255,255,255,0.08)',
    border: 'none', transition: 'all 0.2s', flexShrink: 0,
  })
  const thumbSx = (on: boolean): React.CSSProperties => ({
    position: 'absolute', top: 3, left: on ? 22 : 4,
    width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left 0.2s',
  })
  const inputSx: React.CSSProperties = {
    width: '100%', padding: '10px 14px', fontSize: 14,
    background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)',
    borderRadius: 8, color: 'var(--text)', fontFamily: 'monospace', outline: 'none',
  }
  const card: React.CSSProperties = {
    padding: 24, borderRadius: 12,
    background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
    border: '1px solid var(--border)',
  }
  const sectionLabel: React.CSSProperties = {
    fontSize: 11, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: '0.1em',
    textTransform: 'uppercase', marginBottom: 16, marginTop: 8,
    paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.04)',
  }
  const fieldLabel: React.CSSProperties = {
    fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6,
  }

  interface ToggleRowProps { label: string; desc: string; value: boolean; onToggle: () => void }
  const ToggleRow = ({ label, desc, value, onToggle }: ToggleRowProps) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
      <div>
        <div style={{ fontSize: 14, color: 'var(--text)', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--text3)' }}>{desc}</div>
      </div>
      <button onClick={onToggle} style={toggleSx(value)} aria-label={label}>
        <div style={thumbSx(value)} />
      </button>
    </div>
  )

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Settings</h1>
        <p style={{ fontSize: 13, color: 'var(--text2)' }}>Account · Risk · Integrations · Preferences</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 20 }}>
        {/* Account */}
        <div style={card}>
          <div style={sectionLabel}>Account Settings</div>
          <div style={{ marginBottom: 16 }}>
            <label style={fieldLabel}>Demo Account Balance ($)</label>
            <input type="number" value={balance} onChange={e => setBalance(e.target.value)} style={inputSx} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={fieldLabel}>Default Risk Per Trade (%)</label>
            <input type="number" step="0.5" min="0.5" max="5" value={risk} onChange={e => setRisk(e.target.value)} style={inputSx} />
            <div style={{ marginTop: 6, fontSize: 11, fontFamily: 'monospace',
              color: Number(risk) <= 1 ? 'var(--green)' : Number(risk) <= 2 ? 'var(--amber)' : 'var(--red)' }}>
              {Number(risk) <= 1 ? '✓ Conservative — recommended' : Number(risk) <= 2 ? '◎ Moderate' : '⚠ High risk — not recommended'}
            </div>
          </div>

          <div style={sectionLabel}>API Integrations</div>
          <div style={{ marginBottom: 16 }}>
            <label style={fieldLabel}>FastAPI Signal Engine URL</label>
            <input type="url" value={apiUrl} onChange={e => setApiUrl(e.target.value)} style={inputSx} />
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>
              Local: http://localhost:8000 · Production: https://your-api.railway.app
            </div>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(0,168,255,0.06)', border: '1px solid rgba(0,168,255,0.15)', fontSize: 12, color: 'var(--cyan)' }}>
            ℹ OpenAI API key is set via OPENAI_API_KEY environment variable (server-side only)
          </div>
        </div>

        {/* Preferences */}
        <div style={card}>
          <div style={sectionLabel}>Trading Preferences</div>
          <ToggleRow label="News Event Filter" desc="Block signals during high-impact news periods" value={newsFilter} onToggle={() => setNewsFilter(v => !v)} />
          <ToggleRow label="Auto Risk Calculator" desc="Auto-calculate lot size when logging trades" value={autocalc} onToggle={() => setAutocalc(v => !v)} />
          <ToggleRow label="Signal Notifications" desc="Browser alerts when new signals are generated" value={notifications} onToggle={() => setNotifications(v => !v)} />

          <div style={{ ...sectionLabel, marginTop: 20 }}>Active Symbols</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            {SYMBOLS.map(s => (
              <div key={s} style={{ padding: '8px 16px', borderRadius: 8, background: 'rgba(0,168,255,0.1)', border: '1px solid rgba(0,168,255,0.25)', fontFamily: 'monospace', fontSize: 13, color: 'var(--cyan)', fontWeight: 600 }}>
                {s}
              </div>
            ))}
          </div>

          <div style={{ ...sectionLabel, marginTop: 0 }}>Trading Rules Summary</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.9 }}>
            <div>• Minimum RR: <span style={{ color: 'var(--green)' }}>1:2</span></div>
            <div>• Timeframes: <span style={{ color: 'var(--cyan)' }}>H4 → H1 → M15</span></div>
            <div>• News filter active: <span style={{ color: newsFilter ? 'var(--green)' : 'var(--red)' }}>{newsFilter ? '✓ On' : '✕ Off'}</span></div>
            <div>• Max risk per trade: <span style={{ color: 'var(--amber)' }}>{risk}%</span></div>
            <div>• Demo mode: <span style={{ color: 'var(--green)' }}>✓ Always active</span></div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div style={{ padding: '20px 22px', borderRadius: 12, marginBottom: 20, background: 'rgba(255,181,71,0.04)', border: '1px solid rgba(255,181,71,0.15)' }}>
        <div style={{ fontSize: 11, color: 'var(--amber)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 10 }}>⚠ RISK DISCLAIMER</div>
        <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7 }}>
          This application is an <strong style={{ color: 'var(--amber)' }}>educational tool only</strong>.
          Designed for demo trading and strategy testing.
          This system does <strong style={{ color: 'var(--red)' }}>NOT guarantee profits</strong>.
          Past signal performance does not indicate future results.
          Always practice risk management. Never risk money you cannot afford to lose.
        </p>
        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text3)', fontFamily: 'monospace' }}>
          {DISCLAIMER}
        </div>
      </div>

      <button onClick={save} style={{
        padding: '12px 32px', borderRadius: 10, border: saved ? '1px solid rgba(0,229,160,0.4)' : 'none',
        background: saved ? 'rgba(0,229,160,0.15)' : 'linear-gradient(135deg,#00a8ff,#0057ff)',
        color: saved ? 'var(--green)' : '#fff',
        fontWeight: 600, fontSize: 14, cursor: 'pointer', transition: 'all 0.3s',
      }}>
        {saved ? '✓ Settings Saved' : 'Save Settings'}
      </button>
    </div>
  )
}
