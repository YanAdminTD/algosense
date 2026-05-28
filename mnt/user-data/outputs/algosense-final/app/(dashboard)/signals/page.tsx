'use client'
import { useState } from 'react'
import { MOCK_SIGNALS, DISCLAIMER, MIN_RR } from '@/lib/constants'

const dirColor: Record<string, string> = {
  BUY:  '#00e5a0',
  SELL: '#ff3d5a',
  WAIT: '#ffb547',
}

export default function SignalsPage() {
  const [filter, setFilter] = useState<string>('all')
  const [selected, setSelected] = useState<string | null>(null)

  const filtered = filter === 'all'
    ? MOCK_SIGNALS
    : MOCK_SIGNALS.filter(s => s.direction === filter)

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Signal Engine</h1>
          <p style={{ fontSize: 13, color: 'var(--text2)' }}>
            Rule-based signals · BOS · FVG · Liquidity sweep · RR ≥ 1:{MIN_RR}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'BUY', 'SELL', 'WAIT'].map(f => {
            const col = f === 'all' ? 'var(--cyan)' : (dirColor[f] ?? 'var(--cyan)')
            return (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '7px 16px', borderRadius: 8, border: '1px solid',
                borderColor: filter === f ? col : 'var(--border)',
                background: filter === f ? `${col}18` : 'transparent',
                color: filter === f ? col : 'var(--text2)',
                cursor: 'pointer', fontSize: 12, fontFamily: 'monospace', fontWeight: 600,
              }}>{f.toUpperCase()}</button>
            )
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        {filtered.map((sig) => {
          const col  = dirColor[sig.direction] ?? 'var(--text2)'
          const open = selected === sig.id
          return (
            <div
              key={sig.id}
              onClick={() => setSelected(open ? null : sig.id)}
              style={{
                padding: 22, borderRadius: 12, cursor: 'pointer',
                background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
                border: `1px solid ${open ? 'rgba(0,168,255,0.35)' : 'var(--border)'}`,
                transition: 'border-color 0.2s',
              }}
            >
              {/* Symbol + dir badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: `${col}15`, border: `1px solid ${col}30`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: col,
                  }}>{sig.symbol.slice(0, 3)}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{sig.symbol}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace' }}>Confidence {sig.confidence_score}%</div>
                  </div>
                </div>
                <span style={{
                  background: `${col}18`, color: col, border: `1px solid ${col}30`,
                  borderRadius: 6, padding: '3px 10px',
                  fontSize: 10, fontFamily: 'monospace', fontWeight: 600, letterSpacing: '0.08em',
                }}>{sig.direction}</span>
              </div>

              {/* Price levels */}
              {sig.entry_price != null ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 14 }}>
                  {([
                    ['ENTRY', sig.entry_price, 'var(--text)'],
                    ['SL',    sig.stop_loss,    'var(--red)'],
                    ['TP',    sig.take_profit,  'var(--green)'],
                    ['RR',    `1:${sig.risk_reward}`, 'var(--cyan)'],
                  ] as [string, string|number|null, string][]).map(([l, v, c]) => (
                    <div key={l} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '8px 10px' }}>
                      <div style={{ fontSize: 9, color: 'var(--text3)', fontFamily: 'monospace', marginBottom: 4 }}>{l}</div>
                      <div style={{ fontSize: 12, fontFamily: 'monospace', color: c, fontWeight: 600 }}>{v}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  padding: '12px 14px', marginBottom: 14, borderRadius: 8,
                  background: 'rgba(255,181,71,0.06)', border: '1px solid rgba(255,181,71,0.15)',
                  fontSize: 12, color: 'var(--amber)',
                }}>⏳ No valid setup. Waiting for structure...</div>
              )}

              {/* Confidence bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
                  <div style={{ width: `${sig.confidence_score}%`, height: '100%', background: col, borderRadius: 2 }} />
                </div>
                <span style={{ fontSize: 10, color: col, fontFamily: 'monospace' }}>{sig.confidence_score}/100</span>
              </div>

              <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>{sig.explanation}</p>

              {/* Invalidation when expanded */}
              {open && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 9, color: 'var(--red)', fontFamily: 'monospace', letterSpacing: '0.1em', marginBottom: 6 }}>
                    INVALIDATION
                  </div>
                  <p style={{ fontSize: 12, color: '#ff3d5a90' }}>{sig.invalidation}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Rules reminder */}
      <div style={{
        padding: '16px 20px', borderRadius: 12,
        background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
        border: '1px solid var(--border)',
      }}>
        <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 12 }}>ACTIVE TRADING RULES</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {['H4 Trend ✓','H1 Structure ✓','M15 Entry ✓','Liquidity Sweep ✓','BOS Confirmed ✓','FVG Present ✓','RR ≥ 1:2 ✓','No News Risk ✓'].map(r => (
            <span key={r} style={{
              fontSize: 11, background: 'rgba(0,168,255,0.08)', border: '1px solid rgba(0,168,255,0.15)',
              color: 'var(--cyan)', borderRadius: 6, padding: '4px 10px', fontFamily: 'monospace',
            }}>{r}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
