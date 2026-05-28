'use client'
import { useState, useCallback } from 'react'
import { MOCK_TRADES, DISCLAIMER } from '@/lib/constants'

// ─── Types ───────────────────────────────────────────────────────────────────
interface ScoreBreakdown { discipline: number; risk_management: number; strategy_adherence: number; consistency: number }
interface Mistake  { title: string; severity: 'critical' | 'warning'; count: number; detail: string; fix: string }
interface Violation{ title: string; type: 'structural' | 'emotional' | 'risk'; trades_affected: string[]; detail: string }
interface Positive { title: string; detail: string }
interface PlanItem { priority: number; action: string; why: string; how: string }
interface ReviewData {
  summary: string
  performance_score: number
  score_breakdown: ScoreBreakdown
  repeated_mistakes: Mistake[]
  strategy_violations: Violation[]
  positive_patterns: Positive[]
  improvement_plan: PlanItem[]
  daily_note: string
  weekly_note: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const scoreColor = (v: number) => v >= 75 ? '#00e5a0' : v >= 50 ? '#00a8ff' : v >= 30 ? '#ffb547' : '#ff3d5a'
const gradeLabel = (v: number) => v >= 90 ? 'A+' : v >= 80 ? 'A' : v >= 70 ? 'B' : v >= 60 ? 'C' : v >= 40 ? 'D' : 'F'
const typeColor: Record<string, string> = { structural: '#ffb547', emotional: '#b794f4', risk: '#ff3d5a' }
const sevColor:  Record<string, string> = { critical: '#ff3d5a', warning: '#ffb547' }

function ScoreRing({ score, label, size = 72 }: { score: number; label: string; size?: number }) {
  const r    = (size - 8) / 2
  const circ = 2 * Math.PI * r
  const dash = circ * (score / 100)
  const col  = scoreColor(score)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={6} />
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={col} strokeWidth={6}
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace', fontWeight: 600, fontSize: 16, color: col }}>
          {score}
        </div>
      </div>
      <div style={{ fontSize: 9, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.08em', textTransform: 'uppercase', textAlign: 'center' }}>{label.replace('_', ' ')}</div>
    </div>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function AIReviewPage() {
  const [period,   setPeriod]   = useState<'daily' | 'weekly' | 'all'>('weekly')
  const [status,   setStatus]   = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [result,   setResult]   = useState<ReviewData | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const periodTrades = MOCK_TRADES.filter(t => {
    const d = Date.now() - new Date(t.created_at).getTime()
    if (period === 'daily')  return d < 86400000
    if (period === 'weekly') return d < 7 * 86400000
    return true
  })

  const runAnalysis = useCallback(async () => {
    if (periodTrades.length === 0) return
    setStatus('loading')
    setResult(null)
    setErrorMsg('')
    try {
      const res = await fetch('/api/ai-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trades: periodTrades, period }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`)
      setResult(json.data as ReviewData)
      setStatus('done')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Unknown error')
      setStatus('error')
    }
  }, [period, periodTrades])

  const pnl   = periodTrades.reduce((s, t) => s + t.profit_loss, 0)
  const wins  = periodTrades.filter(t => t.result === 'win').length
  const wr    = periodTrades.length ? Math.round(wins / periodTrades.length * 100) : 0

  return (
    <div style={{ padding: 28 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--cyan)', fontFamily: 'monospace', letterSpacing: '0.15em', marginBottom: 6 }}>AI REVIEW · OPENAI GPT-4o · DEMO MODE</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Trade Analysis</h1>
          <p style={{ fontSize: 13, color: 'var(--text2)' }}>AI-powered journal review · mistakes · patterns · improvement plan</p>
        </div>
        <button
          onClick={runAnalysis}
          disabled={status === 'loading' || periodTrades.length === 0}
          style={{
            padding: '11px 24px', borderRadius: 10, border: 'none', fontSize: 14, fontWeight: 600,
            cursor: status === 'loading' || periodTrades.length === 0 ? 'not-allowed' : 'pointer',
            background: status === 'loading' ? 'rgba(0,168,255,0.08)' : 'linear-gradient(135deg,#00a8ff,#4299e1)',
            color: status === 'loading' ? 'var(--text2)' : '#000',
            opacity: periodTrades.length === 0 ? 0.4 : 1,
            display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s',
          }}
        >
          {status === 'loading' ? (
            <><span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.2)', borderTop: '2px solid #fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />Analyzing...</>
          ) : '◉ Run AI Analysis'}
        </button>
      </div>

      {/* Period tabs + stats */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid var(--border)', padding: 3, gap: 2 }}>
          {(['daily', 'weekly', 'all'] as const).map(p => (
            <button key={p} onClick={() => { setPeriod(p); setResult(null); setStatus('idle') }} style={{
              padding: '8px 18px', borderRadius: 7, fontSize: 12, fontWeight: period === p ? 700 : 400,
              border: 'none', cursor: 'pointer', transition: 'all 0.2s',
              background: period === p ? 'var(--cyan)' : 'transparent',
              color:      period === p ? '#000'        : 'var(--text2)',
            }}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
        {periodTrades.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { label: `${wr}% WR`,          color: wr >= 50 ? 'var(--green)' : 'var(--red)' },
              { label: pnl >= 0 ? `+$${pnl}` : `-$${Math.abs(pnl)}`, color: pnl >= 0 ? 'var(--green)' : 'var(--red)' },
              { label: `${periodTrades.length} trades`, color: 'var(--cyan)' },
            ].map(({ label, color }) => (
              <span key={label} style={{ background: `${color}15`, color, border: `1px solid ${color}28`, borderRadius: 6, padding: '3px 10px', fontSize: 10, fontFamily: 'monospace', fontWeight: 600 }}>{label}</span>
            ))}
          </div>
        )}
      </div>

      {/* States */}
      {status === 'idle' && !result && (
        <div style={{
          padding: '80px 40px', textAlign: 'center', borderRadius: 14,
          background: 'linear-gradient(135deg,rgba(255,255,255,0.02),rgba(255,255,255,0.005))',
          border: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 56, opacity: 0.1, marginBottom: 16 }}>◉</div>
          <div style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 8 }}>
            Ready to analyze {periodTrades.length} {period} trade{periodTrades.length !== 1 ? 's' : ''}
          </div>
          <p style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 24, maxWidth: 360, margin: '0 auto 24px' }}>
            OpenAI GPT-4o will review your journal for mistakes, strategy violations, and create a personalized improvement plan.
          </p>
          <button onClick={runAnalysis} disabled={periodTrades.length === 0} style={{
            padding: '12px 32px', borderRadius: 10, border: 'none', fontSize: 14, fontWeight: 600,
            background: 'linear-gradient(135deg,#00a8ff,#4299e1)', color: '#000', cursor: 'pointer',
          }}>◉ Run AI Analysis</button>
          <div style={{ marginTop: 20, fontSize: 11, color: 'var(--text3)', fontFamily: 'monospace' }}>⚠ {DISCLAIMER}</div>
        </div>
      )}

      {status === 'loading' && (
        <div style={{ padding: '60px 40px', textAlign: 'center', borderRadius: 14, border: '1px solid var(--border)', background: 'linear-gradient(135deg,rgba(255,255,255,0.02),rgba(255,255,255,0.005))' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <div style={{ width: 24, height: 24, border: '2px solid rgba(0,168,255,0.2)', borderTop: '2px solid var(--cyan)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontFamily: 'monospace', fontSize: 14, color: 'var(--cyan)' }}>AI is analyzing your trades...</span>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div style={{ padding: '40px', textAlign: 'center', borderRadius: 14, border: '1px solid rgba(255,61,90,0.25)', background: 'rgba(255,61,90,0.05)' }}>
          <div style={{ fontSize: 13, color: 'var(--red)', marginBottom: 8 }}>Analysis failed</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 20 }}>{errorMsg}</div>
          <button onClick={runAnalysis} style={{ padding: '10px 22px', borderRadius: 8, background: 'rgba(0,168,255,0.1)', border: '1px solid var(--border2)', color: 'var(--cyan)', cursor: 'pointer', fontSize: 13 }}>Retry</button>
        </div>
      )}

      {/* Results */}
      {status === 'done' && result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Summary banner */}
          <div style={{ padding: '18px 22px', borderRadius: 12, background: 'rgba(0,168,255,0.04)', border: '1px solid var(--border2)' }}>
            <div style={{ fontSize: 9, color: 'var(--cyan)', fontFamily: 'monospace', letterSpacing: '0.14em', marginBottom: 8 }}>AI ANALYSIS · EDUCATIONAL · DEMO MODE</div>
            <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7 }}>{result.summary}</p>
          </div>

          {/* Score overview */}
          <div style={{ padding: '24px 28px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 64, fontWeight: 800, color: scoreColor(result.performance_score), fontFamily: 'monospace', lineHeight: 1 }}>{result.performance_score}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>Performance Score</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: scoreColor(result.performance_score) }}>{gradeLabel(result.performance_score)}</div>
              </div>
              <div style={{ width: 1, height: 80, background: 'var(--border)' }} />
              <div style={{ display: 'flex', gap: 20, flex: 1, flexWrap: 'wrap' }}>
                {Object.entries(result.score_breakdown).map(([k, v]) => (
                  <ScoreRing key={k} score={v} label={k} />
                ))}
              </div>
            </div>
          </div>

          {/* Notes row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ padding: '20px 22px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ width: 3, height: 14, background: '#b794f4', borderRadius: 2 }} />
                <div style={{ fontSize: 10, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Daily Note</div>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, fontStyle: 'italic', borderLeft: '2px solid #b794f4', paddingLeft: 12 }}>"{result.daily_note}"</p>
            </div>
            <div style={{ padding: '20px 22px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ width: 3, height: 14, background: 'var(--cyan)', borderRadius: 2 }} />
                <div style={{ fontSize: 10, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Weekly Summary</div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7 }}>{result.weekly_note}</p>
            </div>
          </div>

          {/* Mistakes */}
          {result.repeated_mistakes.length > 0 && (
            <div style={{ padding: '22px 24px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                <div style={{ width: 3, height: 18, background: 'var(--red)', borderRadius: 2 }} />
                <div style={{ fontSize: 11, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Repeated Mistakes</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {result.repeated_mistakes.map((m, i) => (
                  <div key={i} style={{ padding: '16px 18px', borderRadius: 10, background: `${sevColor[m.severity]}08`, border: `1px solid ${sevColor[m.severity]}20` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{m.title}</span>
                      <span style={{ background: `${sevColor[m.severity]}18`, color: sevColor[m.severity], border: `1px solid ${sevColor[m.severity]}28`, borderRadius: 5, padding: '1px 8px', fontSize: 10, fontFamily: 'monospace' }}>{m.severity}</span>
                      {m.count > 1 && <span style={{ fontSize: 10, color: 'var(--text2)', fontFamily: 'monospace' }}>×{m.count}</span>}
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 10 }}>{m.detail}</p>
                    <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--green)', whiteSpace: 'nowrap', marginTop: 1 }}>FIX →</span>
                      <p style={{ fontSize: 13, color: 'var(--green)', lineHeight: 1.5, fontStyle: 'italic' }}>{m.fix}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Violations + Positives row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {result.strategy_violations.length > 0 && (
              <div style={{ padding: '22px 24px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                  <div style={{ width: 3, height: 18, background: 'var(--amber)', borderRadius: 2 }} />
                  <div style={{ fontSize: 11, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Strategy Violations</div>
                </div>
                {result.strategy_violations.map((v, i) => (
                  <div key={i} style={{ padding: '12px 14px', marginBottom: 10, borderRadius: 8, background: `${typeColor[v.type] ?? 'var(--amber)'}08`, borderLeft: `2px solid ${typeColor[v.type] ?? 'var(--amber)'}40` }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', marginBottom: 4 }}>{v.title}</div>
                    <span style={{ background: `${typeColor[v.type] ?? 'var(--amber)'}18`, color: typeColor[v.type] ?? 'var(--amber)', borderRadius: 5, padding: '1px 7px', fontSize: 9, fontFamily: 'monospace' }}>{v.type}</span>
                    <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6, marginTop: 8 }}>{v.detail}</p>
                  </div>
                ))}
              </div>
            )}
            {result.positive_patterns.length > 0 && (
              <div style={{ padding: '22px 24px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                  <div style={{ width: 3, height: 18, background: 'var(--green)', borderRadius: 2 }} />
                  <div style={{ fontSize: 11, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Positive Patterns</div>
                </div>
                {result.positive_patterns.map((p, i) => (
                  <div key={i} style={{ padding: '12px 14px', marginBottom: 10, borderRadius: 8, background: 'rgba(0,229,160,0.05)', borderLeft: '2px solid rgba(0,229,160,0.4)', display: 'flex', gap: 10 }}>
                    <span style={{ color: 'var(--green)', fontSize: 14, marginTop: 1 }}>✓</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--green)', marginBottom: 4 }}>{p.title}</div>
                      <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>{p.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Improvement plan */}
          {result.improvement_plan.length > 0 && (
            <div style={{ padding: '22px 24px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                <div style={{ width: 3, height: 18, background: 'var(--cyan)', borderRadius: 2 }} />
                <div style={{ fontSize: 11, color: 'var(--text2)', fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Improvement Plan</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {result.improvement_plan.map((item, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '36px 1fr', gap: 14 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: i === 0 ? 'var(--cyan)' : i === 1 ? 'rgba(0,168,255,0.3)' : 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace', fontWeight: 700, fontSize: 14, color: i === 0 ? '#000' : 'var(--text2)', flexShrink: 0 }}>
                      {item.priority}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 5 }}>{item.action}</div>
                      <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, lineHeight: 1.5 }}>
                        <span style={{ color: 'var(--amber)', marginRight: 6 }}>Why:</span>{item.why}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5, padding: '8px 12px', background: 'rgba(0,168,255,0.08)', borderRadius: 8, borderLeft: '2px solid var(--cyan)' }}>
                        <span style={{ color: 'var(--cyan)', marginRight: 6 }}>How:</span>{item.how}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Spin keyframes */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
