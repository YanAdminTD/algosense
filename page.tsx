import { Metadata } from 'next'
import { MOCK_SIGNALS, MOCK_TRADES, DISCLAIMER } from '@/lib/constants'

export const metadata: Metadata = { title: 'Dashboard — AlgoSense' }

const dirColor: Record<string, string> = {
  BUY:  '#00e5a0',
  SELL: '#ff3d5a',
  WAIT: '#ffb547',
}
const resultColor: Record<string, string> = {
  win:       '#00e5a0',
  loss:      '#ff3d5a',
  breakeven: '#ffb547',
  open:      '#00a8ff',
}

function fmtPnL(v: number) { return v >= 0 ? `+$${v}` : `-$${Math.abs(v)}` }

export default function DashboardPage() {
  const totalPnL  = MOCK_TRADES.reduce((s, t) => s + t.profit_loss, 0)
  const wins      = MOCK_TRADES.filter(t => t.result === 'win').length
  const winRate   = Math.round(wins / MOCK_TRADES.length * 100)

  return (
    <div style={{ padding: 28 }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
          Market Overview
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text2)' }}>
          Live bias · Signal confidence · Risk monitor
        </p>
      </div>

      {/* Disclaimer */}
      <div style={{
        padding: '10px 16px', borderRadius: 8, marginBottom: 24,
        background: 'rgba(255,181,71,0.06)', border: '1px solid rgba(255,181,71,0.2)',
        fontSize: 11, color: 'var(--amber)', fontFamily: 'monospace',
      }}>⚠ {DISCLAIMER}</div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Account Balance', value: '$10,000',         color: 'var(--cyan)'  },
          { label: 'Total P&L',       value: fmtPnL(totalPnL),  color: totalPnL >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Win Rate',        value: `${winRate}%`,     color: 'var(--green)' },
          { label: 'Min RR Target',   value: '1:2.0',           color: 'var(--amber)' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            padding: '20px 22px', borderRadius: 12,
            background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 8 }}>
              {label.toUpperCase()}
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color, fontFamily: 'monospace' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Signal cards */}
      <div style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 10 }}>
        MARKET BIAS · 4H TREND
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {MOCK_SIGNALS.map((sig) => {
          const col = dirColor[sig.direction] ?? 'var(--text2)'
          return (
            <div key={sig.symbol} style={{
              padding: 20, borderRadius: 12,
              background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
              border: '1px solid var(--border)', position: 'relative', overflow: 'hidden',
            }}>
              <div style={{
                position: 'absolute', top: 0, right: 0, width: 56, height: 56,
                background: `radial-gradient(circle at top right, ${col}20 0%, transparent 70%)`,
              }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>
                    {sig.symbol}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>
                    {sig.entry_price != null ? `Entry: ${sig.entry_price}` : 'No setup'}
                  </div>
                </div>
                <span style={{
                  background: `${col}18`, color: col, border: `1px solid ${col}30`,
                  borderRadius: 6, padding: '2px 9px',
                  fontSize: 10, fontFamily: 'monospace', fontWeight: 600, letterSpacing: '0.08em',
                }}>{sig.direction}</span>
              </div>

              {/* Confidence bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
                  <div style={{
                    width: `${sig.confidence_score}%`, height: '100%',
                    background: `linear-gradient(90deg, ${col}80, ${col})`, borderRadius: 2,
                  }} />
                </div>
                <span style={{ fontSize: 11, fontFamily: 'monospace', color: col, minWidth: 28 }}>
                  {sig.confidence_score}
                </span>
              </div>

              {sig.entry_price != null && (
                <div style={{ display: 'flex', gap: 10 }}>
                  {([['SL', sig.stop_loss, 'var(--red)'], ['TP', sig.take_profit, 'var(--green)'], ['RR', `1:${sig.risk_reward}`, 'var(--cyan)']] as [string, string|number|null, string][]).map(([l, v, c]) => (
                    <div key={l} style={{ flex: 1 }}>
                      <div style={{ fontSize: 9, color: c, fontFamily: 'monospace', marginBottom: 2 }}>{l}</div>
                      <div style={{ fontSize: 11, color: c, fontWeight: 600, fontFamily: 'monospace' }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Recent trades */}
      <div style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 10 }}>
        RECENT TRADES
      </div>
      <div style={{
        borderRadius: 12, overflow: 'hidden',
        background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
        border: '1px solid var(--border)',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Symbol','Dir','Result','P&L','Lesson'].map(h => (
                <th key={h} style={{
                  padding: '12px 16px', textAlign: 'left',
                  fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, fontWeight: 500,
                }}>{h.toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MOCK_TRADES.slice(0, 5).map((t, i) => {
              const dc = dirColor[t.direction] ?? 'var(--text2)'
              const rc = resultColor[t.result] ?? 'var(--text2)'
              return (
                <tr key={t.id} style={{
                  borderBottom: '1px solid rgba(255,255,255,0.02)',
                  background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent',
                }}>
                  <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{t.symbol}</td>
                  <td style={{ padding: '11px 16px' }}>
                    <span style={{ color: dc, fontSize: 11, fontFamily: 'monospace', fontWeight: 600 }}>{t.direction}</span>
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    <span style={{
                      background: `${rc}15`, color: rc, border: `1px solid ${rc}30`,
                      borderRadius: 5, padding: '2px 8px', fontSize: 10, fontFamily: 'monospace', fontWeight: 600,
                    }}>{t.result.toUpperCase()}</span>
                  </td>
                  <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: rc }}>
                    {fmtPnL(t.profit_loss)}
                  </td>
                  <td style={{ padding: '11px 16px', fontSize: 12, color: 'var(--text2)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.lesson || t.mistake || '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
