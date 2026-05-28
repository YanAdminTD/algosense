'use client'
import { useState, useMemo } from 'react'
import { MOCK_TRADES, SYMBOLS, DISCLAIMER } from '@/lib/constants'
import type { TradeResult, TradeSymbol, TradeDirection } from '@/types/database'

// ─── types ───────────────────────────────────────────────────────────────────
interface TradeEntry {
  id: string
  symbol: string
  direction: string
  entry_price: number
  stop_loss: number
  take_profit: number
  lot_size: number
  risk_percent: number
  result: string
  profit_loss: number
  screenshot_url: string | null
  reason_for_entry: string
  mistake: string
  lesson: string
  created_at: string
}

// ─── helpers ─────────────────────────────────────────────────────────────────
const RESULTS: TradeResult[]   = ['win', 'loss', 'breakeven', 'open']
const DIRECTIONS: TradeDirection[] = ['BUY', 'SELL']

const dirColor: Record<string, string> = { BUY: '#00e5a0', SELL: '#ff3d5a' }
const resultColor: Record<string, string> = { win: '#00e5a0', loss: '#ff3d5a', breakeven: '#ffb547', open: '#00a8ff' }

function fmtPnL(v: number) { return v >= 0 ? `+$${v}` : `-$${Math.abs(v)}` }
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const EMPTY: Omit<TradeEntry, 'id' | 'created_at'> = {
  symbol: 'XAUUSD', direction: 'BUY',
  entry_price: 0, stop_loss: 0, take_profit: 0,
  lot_size: 0.1, risk_percent: 1,
  result: 'open', profit_loss: 0,
  screenshot_url: null,
  reason_for_entry: '', mistake: '', lesson: '',
}

// ─── component ───────────────────────────────────────────────────────────────
export default function JournalPage() {
  const [trades, setTrades]       = useState<TradeEntry[]>(MOCK_TRADES.map(t => ({...t, mistake: t.mistake ?? '', lesson: t.lesson ?? '', screenshot_url: t.screenshot_url ?? null, reason_for_entry: t.reason_for_entry ?? ''})))
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({ ...EMPTY })
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [filterResult, setFilterResult] = useState<string>('all')
  const [filterSymbol, setFilterSymbol] = useState<string>('all')
  const [search, setSearch]       = useState('')

  const filtered = useMemo(() => trades.filter(t => {
    if (filterResult !== 'all' && t.result !== filterResult) return false
    if (filterSymbol !== 'all' && t.symbol !== filterSymbol) return false
    if (search) {
      const q = search.toLowerCase()
      return t.symbol.toLowerCase().includes(q) ||
        t.reason_for_entry.toLowerCase().includes(q) ||
        t.mistake.toLowerCase().includes(q) ||
        t.lesson.toLowerCase().includes(q)
    }
    return true
  }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()), [trades, filterResult, filterSymbol, search])

  const stats = useMemo(() => {
    const closed = trades.filter(t => t.result !== 'open')
    const wins   = trades.filter(t => t.result === 'win')
    return {
      total: trades.length,
      wins: wins.length,
      losses: trades.filter(t => t.result === 'loss').length,
      winRate: closed.length ? Math.round(wins.length / closed.length * 100) : 0,
      pnl: trades.reduce((s, t) => s + t.profit_loss, 0),
    }
  }, [trades])

  const set = (k: string, v: string | number | null) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.entry_price || !form.stop_loss || !form.take_profit) return
    const t: TradeEntry = {
      ...form,
      id: `t${Date.now()}`,
      entry_price:  Number(form.entry_price),
      stop_loss:    Number(form.stop_loss),
      take_profit:  Number(form.take_profit),
      lot_size:     Number(form.lot_size),
      risk_percent: Number(form.risk_percent),
      profit_loss:  Number(form.profit_loss) || 0,
      created_at: new Date().toISOString(),
    }
    setTrades(prev => [t, ...prev])
    setForm({ ...EMPTY })
    setShowForm(false)
  }

  const inputSx: React.CSSProperties = {
    width: '100%', padding: '9px 12px', fontSize: 13,
    background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)',
    borderRadius: 8, color: 'var(--text)', fontFamily: 'monospace', outline: 'none',
  }
  const labelSx: React.CSSProperties = {
    fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace',
    letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: 5,
  }

  return (
    <div style={{ padding: 28 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Trade Journal</h1>
          <p style={{ fontSize: 13, color: 'var(--text2)' }}>Record · Review · Improve</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: '10px 22px', borderRadius: 10, fontSize: 14, fontWeight: 600,
            background: showForm ? 'rgba(255,61,90,0.12)' : 'linear-gradient(135deg,rgba(0,168,255,0.2),rgba(0,87,255,0.1))',
            color: showForm ? 'var(--red)' : 'var(--cyan)', cursor: 'pointer',
            border: `1px solid ${showForm ? 'rgba(255,61,90,0.25)' : 'rgba(0,168,255,0.25)'}`,
          } as React.CSSProperties}
        >{showForm ? '✕ Cancel' : '+ Log Trade'}</button>
      </div>

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Trades',   value: stats.total,                                    color: 'var(--cyan)'  },
          { label: 'Win Rate', value: `${stats.winRate}%`,                             color: 'var(--green)' },
          { label: 'Wins',     value: stats.wins,                                      color: 'var(--green)' },
          { label: 'Losses',   value: stats.losses,                                    color: 'var(--red)'   },
          { label: 'Net P&L',  value: fmtPnL(stats.pnl), color: stats.pnl >= 0 ? 'var(--green)' : 'var(--red)' },
        ].map(s => (
          <div key={s.label} style={{
            padding: '14px 18px', borderRadius: 10,
            background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
            border: '1px solid var(--border)',
          }}>
            <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace', marginBottom: 6 }}>{s.label.toUpperCase()}</div>
            <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'monospace', color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Trade form */}
      {showForm && (
        <div style={{
          padding: 24, borderRadius: 12, marginBottom: 20,
          background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
          border: '1px solid var(--border2)',
        }}>
          <div style={{ fontSize: 11, color: 'var(--cyan)', fontFamily: 'monospace', letterSpacing: 1, marginBottom: 20 }}>NEW TRADE ENTRY</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 14 }}>
            <div>
              <label style={labelSx}>Symbol</label>
              <select value={form.symbol} onChange={e => set('symbol', e.target.value)} style={inputSx}>
                {SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={labelSx}>Direction</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {DIRECTIONS.map(d => (
                  <button key={d} onClick={() => set('direction', d)} style={{
                    flex: 1, padding: '9px', borderRadius: 8, border: '1px solid', cursor: 'pointer',
                    borderColor: form.direction === d ? dirColor[d] : 'var(--border)',
                    background: form.direction === d ? `${dirColor[d]}15` : 'transparent',
                    color: form.direction === d ? dirColor[d] : 'var(--text2)',
                    fontFamily: 'monospace', fontSize: 12, fontWeight: 600,
                  }}>{d}</button>
                ))}
              </div>
            </div>
            <div>
              <label style={labelSx}>Entry Price *</label>
              <input type="number" step="any" value={form.entry_price || ''} onChange={e => set('entry_price', e.target.value)} style={inputSx} placeholder="0.0000" />
            </div>
            <div>
              <label style={labelSx}>Stop Loss *</label>
              <input type="number" step="any" value={form.stop_loss || ''} onChange={e => set('stop_loss', e.target.value)} style={inputSx} placeholder="SL" />
            </div>
            <div>
              <label style={labelSx}>Take Profit *</label>
              <input type="number" step="any" value={form.take_profit || ''} onChange={e => set('take_profit', e.target.value)} style={inputSx} placeholder="TP" />
            </div>
            <div>
              <label style={labelSx}>Lot Size</label>
              <input type="number" step="0.01" value={form.lot_size || ''} onChange={e => set('lot_size', e.target.value)} style={inputSx} placeholder="0.10" />
            </div>
            <div>
              <label style={labelSx}>Risk %</label>
              <input type="number" step="0.1" value={form.risk_percent || ''} onChange={e => set('risk_percent', e.target.value)} style={inputSx} placeholder="1.0" />
            </div>
            <div>
              <label style={labelSx}>Result</label>
              <select value={form.result} onChange={e => set('result', e.target.value)} style={inputSx}>
                {RESULTS.map(r => <option key={r} value={r}>{r.toUpperCase()}</option>)}
              </select>
            </div>
            <div>
              <label style={labelSx}>P&L ($)</label>
              <input type="number" value={form.profit_loss || ''} onChange={e => set('profit_loss', e.target.value)} style={inputSx} placeholder="+/-" />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 18 }}>
            {[
              { key: 'reason_for_entry', label: 'Reason for Entry' },
              { key: 'mistake',          label: 'Mistake (if any)' },
              { key: 'lesson',           label: 'Lesson Learned' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label style={labelSx}>{label}</label>
                <textarea
                  rows={3}
                  value={(form as Record<string, string | number | null>)[key] as string || ''}
                  onChange={e => set(key, e.target.value)}
                  style={{ ...inputSx, resize: 'vertical' } as React.CSSProperties}
                  placeholder={`${label}...`}
                />
              </div>
            ))}
          </div>
          <button onClick={handleSave} style={{
            padding: '11px 28px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: 'linear-gradient(135deg,#00a8ff,#0057ff)',
            color: '#fff', fontWeight: 600, fontSize: 14,
          }}>Save Trade</button>
        </div>
      )}

      {/* Search + filter */}
      <div style={{
        padding: '14px 18px', borderRadius: 12, marginBottom: 14,
        background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))',
        border: '1px solid var(--border)',
      }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search trades, symbols, lessons..."
          style={{ ...inputSx, marginBottom: 12 } as React.CSSProperties}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'monospace' }}>{filtered.length} TRADES</span>
          <div style={{ width: 1, height: 14, background: 'var(--border)' }} />
          {['all', ...RESULTS].map(r => (
            <button key={r} onClick={() => setFilterResult(r)} style={{
              padding: '4px 12px', borderRadius: 6, border: '1px solid', cursor: 'pointer', fontSize: 11,
              fontFamily: 'monospace', fontWeight: 600,
              borderColor: filterResult === r ? (resultColor[r] ?? 'var(--cyan)') : 'var(--border)',
              background:  filterResult === r ? `${resultColor[r] ?? 'var(--cyan)'}18` : 'transparent',
              color:       filterResult === r ? (resultColor[r] ?? 'var(--cyan)') : 'var(--text3)',
            }}>{r.toUpperCase()}</button>
          ))}
          <div style={{ width: 1, height: 14, background: 'var(--border)' }} />
          {['all', ...SYMBOLS].map(s => (
            <button key={s} onClick={() => setFilterSymbol(s)} style={{
              padding: '4px 12px', borderRadius: 6, border: '1px solid', cursor: 'pointer', fontSize: 11,
              fontFamily: 'monospace', fontWeight: 600,
              borderColor: filterSymbol === s ? 'var(--cyan)' : 'var(--border)',
              background:  filterSymbol === s ? 'rgba(0,168,255,0.12)' : 'transparent',
              color:       filterSymbol === s ? 'var(--cyan)' : 'var(--text3)',
            }}>{s}</button>
          ))}
        </div>
      </div>

      {/* Trade list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '60px 40px', textAlign: 'center', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.02),rgba(255,255,255,0.005))', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 40, opacity: 0.2, marginBottom: 12 }}>◧</div>
            <div style={{ fontSize: 14, color: 'var(--text2)' }}>No trades match your filters</div>
          </div>
        ) : filtered.map((t) => {
          const dc = dirColor[t.direction] ?? 'var(--text2)'
          const rc = resultColor[t.result] ?? 'var(--text2)'
          const exp = expandedId === t.id
          return (
            <div key={t.id} style={{
              borderRadius: 12, overflow: 'hidden',
              border: `1px solid ${exp ? 'rgba(0,168,255,0.25)' : 'var(--border)'}`,
              transition: 'border-color 0.2s',
            }}>
              {/* Row */}
              <div
                onClick={() => setExpandedId(exp ? null : t.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 0, cursor: 'pointer',
                  background: exp ? 'rgba(0,168,255,0.03)' : 'linear-gradient(135deg,rgba(255,255,255,0.02),rgba(255,255,255,0.005))',
                }}
              >
                <div style={{ width: 4, minHeight: 56, background: rc, alignSelf: 'stretch' }} />
                <div style={{ padding: '12px 16px', minWidth: 100 }}>
                  <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>{t.symbol}</div>
                  <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>{fmtDate(t.created_at)}</div>
                </div>
                <div style={{ padding: '12px 10px' }}>
                  <span style={{ color: dc, fontSize: 11, fontFamily: 'monospace', fontWeight: 600 }}>{t.direction}</span>
                </div>
                <div style={{ padding: '12px 10px' }}>
                  <span style={{
                    background: `${rc}15`, color: rc, border: `1px solid ${rc}30`,
                    borderRadius: 5, padding: '2px 8px', fontSize: 10, fontFamily: 'monospace', fontWeight: 600,
                  }}>{t.result.toUpperCase()}</span>
                </div>
                <div style={{ padding: '12px 10px', fontFamily: 'monospace', fontSize: 12, color: 'var(--text2)' }}>
                  E: {t.entry_price} · SL: {t.stop_loss} · TP: {t.take_profit}
                </div>
                <div style={{ marginLeft: 'auto', padding: '12px 16px', fontFamily: 'monospace', fontSize: 18, fontWeight: 700, color: rc }}>
                  {t.result !== 'open' ? fmtPnL(t.profit_loss) : 'OPEN'}
                </div>
                <div style={{ padding: '12px 16px', fontSize: 10, color: 'var(--text3)' }}>{exp ? '▲' : '▼'}</div>
              </div>

              {/* Expanded */}
              {exp && (
                <div style={{ padding: '18px 22px', background: 'rgba(0,0,0,0.2)', borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                    {[
                      { label: 'REASON FOR ENTRY', text: t.reason_for_entry || '—', color: 'var(--cyan)'  },
                      { label: 'MISTAKE',           text: t.mistake           || '—', color: 'var(--red)'   },
                      { label: 'LESSON LEARNED',    text: t.lesson            || '—', color: 'var(--green)' },
                    ].map(({ label, text, color }) => (
                      <div key={label} style={{
                        padding: 14, borderRadius: 8,
                        background: `${color}08`, borderLeft: `2px solid ${color}40`,
                      }}>
                        <div style={{ fontSize: 9, color, fontFamily: 'monospace', letterSpacing: '0.1em', marginBottom: 8 }}>{label}</div>
                        <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.6, opacity: text === '—' ? 0.4 : 1, fontStyle: text === '—' ? 'italic' : 'normal' }}>{text}</p>
                      </div>
                    ))}
                  </div>
                  {t.screenshot_url && (
                    <div style={{ marginTop: 14, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', maxHeight: 200 }}>
                      <img src={t.screenshot_url} alt="Trade chart" style={{ width: '100%', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
