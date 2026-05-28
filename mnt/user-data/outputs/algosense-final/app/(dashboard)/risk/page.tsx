'use client'
import { useState, useMemo } from 'react'
import { SYMBOLS, DISCLAIMER } from '@/lib/constants'

interface RiskResult {
  riskMoney: number
  slDistance: number
  lotSize: number
  tp1: number
  tp2: number
  tp3: number
  riskLevel: 'conservative' | 'moderate' | 'high'
}

export default function RiskPage() {
  const [balance,  setBalance]  = useState('10000')
  const [riskPct,  setRiskPct]  = useState('1')
  const [entry,    setEntry]    = useState('')
  const [sl,       setSl]       = useState('')
  const [symbol,   setSymbol]   = useState('XAUUSD')
  const [result,   setResult]   = useState<RiskResult | null>(null)

  const riskLevel = useMemo<'conservative' | 'moderate' | 'high'>(() => {
    const r = Number(riskPct)
    return r <= 1 ? 'conservative' : r <= 2 ? 'moderate' : 'high'
  }, [riskPct])

  const calculate = () => {
    const b  = Number(balance)
    const r  = Number(riskPct) / 100
    const e  = Number(entry)
    const s  = Number(sl)
    if (!b || !e || !s) return

    const riskMoney  = b * r
    const slDistance = Math.abs(e - s)
    if (slDistance === 0) return

    const lotSize = riskMoney / slDistance / 100
    const dir     = e > s ? 1 : -1
    const tp1     = e + dir * slDistance * 1.5
    const tp2     = e + dir * slDistance * 2.0
    const tp3     = e + dir * slDistance * 3.0

    setResult({ riskMoney, slDistance, lotSize: Math.round(lotSize * 100) / 100, tp1, tp2, tp3, riskLevel })
  }

  const inputSx: React.CSSProperties = {
    width: '100%', padding: '12px 14px', fontSize: 14,
    background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
    borderRadius: 10, color: 'var(--text)', fontFamily: 'monospace', outline: 'none',
  }
  const labelSx: React.CSSProperties = {
    display: 'block', fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace',
    letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6,
  }
  const riskColor = riskLevel === 'conservative' ? 'var(--green)' : riskLevel === 'moderate' ? 'var(--amber)' : 'var(--red)'

  return (
    <div style={{ padding: 28 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Risk Calculator</h1>
        <p style={{ fontSize: 13, color: 'var(--text2)' }}>Position sizing · Risk management · Lot calculation</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: 24, alignItems: 'start' }}>
        {/* Input panel */}
        <div style={{
          padding: 28, borderRadius: 14,
          background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
          border: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 11, color: 'var(--cyan)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 22 }}>INPUT PARAMETERS</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
            <div>
              <label style={labelSx}>Account Balance ($)</label>
              <input type="number" value={balance} onChange={e => setBalance(e.target.value)} style={inputSx} placeholder="10000" />
            </div>
            <div>
              <label style={labelSx}>Risk % per trade</label>
              <input type="number" step="0.5" min="0.5" max="5" value={riskPct} onChange={e => setRiskPct(e.target.value)} style={inputSx} />
              <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, color: riskColor, fontFamily: 'monospace' }}>
                  {riskLevel === 'conservative' ? '✓ Conservative' : riskLevel === 'moderate' ? '◎ Moderate' : '⚠ High Risk'}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'monospace' }}>
                  =${(Number(balance) * Number(riskPct) / 100).toFixed(0)}
                </span>
              </div>
            </div>
            <div>
              <label style={labelSx}>Symbol</label>
              <select value={symbol} onChange={e => setSymbol(e.target.value)} style={inputSx}>
                {SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={labelSx}>Entry Price</label>
              <input type="number" step="any" value={entry} onChange={e => setEntry(e.target.value)} style={inputSx} placeholder="e.g. 2318.50" />
            </div>
            <div>
              <label style={labelSx}>Stop Loss Price</label>
              <input type="number" step="any" value={sl} onChange={e => setSl(e.target.value)} style={inputSx} placeholder="SL price" />
            </div>
          </div>

          {/* Risk slider */}
          <div style={{ marginBottom: 20 }}>
            <input type="range" min="0.5" max="5" step="0.5" value={riskPct}
              onChange={e => setRiskPct(e.target.value)}
              style={{ width: '100%', accentColor: riskColor }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--text3)', fontFamily: 'monospace', marginTop: 4 }}>
              <span>0.5%</span><span>2%</span><span>5%</span>
            </div>
          </div>

          <button onClick={calculate} style={{
            width: '100%', padding: 14, borderRadius: 12, border: 'none', cursor: 'pointer',
            background: 'linear-gradient(135deg,#00a8ff,#0057ff)',
            color: '#fff', fontWeight: 700, fontSize: 15, letterSpacing: 1,
          }}>CALCULATE →</button>

          <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,181,71,0.06)', border: '1px solid rgba(255,181,71,0.15)', fontSize: 11, color: 'var(--amber)', lineHeight: 1.5 }}>
            ⚠ {DISCLAIMER}
          </div>
        </div>

        {/* Result panel */}
        <div>
          {result ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Main output */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  { label: 'Recommended Lot Size', value: result.lotSize,              color: 'var(--cyan)',  big: true },
                  { label: 'Money at Risk',         value: `$${result.riskMoney.toFixed(2)}`, color: 'var(--red)',   big: true },
                  { label: 'SL Distance',           value: result.slDistance.toFixed(4), color: 'var(--amber)', big: false },
                  { label: 'Account Risk',          value: `${riskPct}%`,              color: riskColor,      big: false },
                ].map(({ label, value, color, big }) => (
                  <div key={label} style={{
                    padding: '22px 24px', borderRadius: 12,
                    background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 8 }}>{label.toUpperCase()}</div>
                    <div style={{ fontSize: big ? 28 : 22, fontWeight: 700, color, fontFamily: 'monospace' }}>{value}</div>
                  </div>
                ))}
              </div>

              {/* TP targets */}
              <div style={{
                padding: '22px', borderRadius: 12,
                background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
                border: '1px solid var(--border)',
              }}>
                <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 16 }}>TAKE PROFIT TARGETS</div>
                {[
                  { rr: '1:1.5', tp: result.tp1, pct: 50 },
                  { rr: '1:2.0', tp: result.tp2, pct: 75 },
                  { rr: '1:3.0', tp: result.tp3, pct: 100 },
                ].map(({ rr, tp, pct }) => (
                  <div key={rr} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', marginBottom: 8, background: 'rgba(0,229,160,0.05)', borderRadius: 8, border: '1px solid rgba(0,229,160,0.12)' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text3)', minWidth: 50 }}>{rr}</span>
                    <div style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', borderRadius: 2 }} />
                    </div>
                    <span style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--green)', fontWeight: 600, minWidth: 80, textAlign: 'right' }}>
                      {tp.toFixed(symbol === 'EURUSD' ? 4 : 2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Warning if high risk */}
              {riskLevel === 'high' && (
                <div style={{ padding: '14px 18px', borderRadius: 10, background: 'rgba(255,61,90,0.08)', border: '1px solid rgba(255,61,90,0.25)', fontSize: 13, color: 'var(--red)' }}>
                  ⚠ Risk above 2% per trade is not recommended for educational demo trading.
                </div>
              )}
            </div>
          ) : (
            <div style={{
              padding: '80px 40px', textAlign: 'center', borderRadius: 14,
              background: 'linear-gradient(135deg,rgba(255,255,255,0.02),rgba(255,255,255,0.005))',
              border: '1px solid var(--border)',
            }}>
              <div style={{ fontSize: 52, opacity: 0.1, marginBottom: 16 }}>◎</div>
              <div style={{ fontSize: 14, color: 'var(--text2)', fontFamily: 'monospace' }}>Enter parameters and click CALCULATE</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
