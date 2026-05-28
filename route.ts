// app/api/ai-review/route.ts
// Server-side AI Review using OpenAI API.
// OPENAI_API_KEY stays server-only — never exposed to browser.
import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { createServerClient } from '@/lib/supabase/server'

// ─── Types ───────────────────────────────────────────────────────────────────

interface TradeRecord {
  created_at: string
  symbol: string
  direction: string
  result: string
  profit_loss: number
  risk_percent: number
  reason_for_entry: string | null
  mistake: string | null
  lesson: string | null
}

// ─── System prompt ────────────────────────────────────────────────────────────

function buildSystemPrompt(): string {
  return `You are an elite trading coach and performance analyst for a manual futures/forex trader.
You analyze trade journals and provide brutally honest, actionable feedback.

TRADING SYSTEM RULES:
- Assets: XAUUSD, EURUSD, BTCUSD, NAS100
- Timeframes: H4 (global trend), H1 (structure), M15 (entry trigger)
- BUY signal requires: H4 uptrend, liquidity sweep below, return above level, structure confirmation, RR ≥ 1:2
- SELL signal requires: H4 downtrend, liquidity sweep above, return below level, structure confirmation, RR ≥ 1:2
- NEVER enter: before high-impact news, RR < 1:2, stop too wide, no clear reason

ANALYSIS RULES:
- Reference actual trade data: symbol, date, mistake text
- Identify RECURRING mistakes (2+ occurrences = critical pattern)
- Classify violations: structural / emotional / risk
- Vague advice is forbidden. "You entered EURUSD on H1 BOS alone twice without M15 FVG" is good.
- Frame everything as educational analysis for demo trading only.

DISCLAIMER: This is educational analysis only. Not financial advice. No profit is guaranteed.

OUTPUT FORMAT: Respond with valid JSON only. No markdown fences, no prose outside the JSON object.
{
  "summary": "string — 2-3 sentence executive summary",
  "performance_score": 0-100,
  "score_breakdown": {
    "discipline": 0-100,
    "risk_management": 0-100,
    "strategy_adherence": 0-100,
    "consistency": 0-100
  },
  "repeated_mistakes": [
    { "title": "string", "severity": "critical|warning", "count": number, "detail": "string", "fix": "string" }
  ],
  "strategy_violations": [
    { "title": "string", "type": "structural|emotional|risk", "trades_affected": ["string"], "detail": "string" }
  ],
  "positive_patterns": [
    { "title": "string", "detail": "string" }
  ],
  "improvement_plan": [
    { "priority": number, "action": "string", "why": "string", "how": "string" }
  ],
  "daily_note": "string — one sharp honest sentence",
  "weekly_note": "string — one paragraph assessment"
}`
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  // Validate API key presence server-side
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'OpenAI API key not configured. Add OPENAI_API_KEY to your environment variables.' },
      { status: 503 }
    )
  }

  let trades: TradeRecord[]
  let period: string

  try {
    const body = await req.json()
    trades = body.trades ?? []
    period = body.period ?? 'weekly'
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!Array.isArray(trades)) {
    return NextResponse.json({ error: 'trades must be an array' }, { status: 422 })
  }

  // If caller sent empty array, fetch from Supabase
  if (trades.length === 0) {
    try {
      const supabase = createServerClient()
      const cutoff =
        period === 'daily'
          ? new Date(Date.now() - 86400000).toISOString()
          : period === 'weekly'
          ? new Date(Date.now() - 7 * 86400000).toISOString()
          : undefined

      let query = supabase
        .from('trades')
        .select('created_at,symbol,direction,result,profit_loss,risk_percent,reason_for_entry,mistake,lesson')
        .order('created_at', { ascending: false })
      if (cutoff) query = query.gte('created_at', cutoff)

      const { data, error } = await query
      if (error) throw new Error(error.message)
      trades = (data ?? []) as TradeRecord[]
    } catch (err) {
      return NextResponse.json(
        { error: `Failed to fetch trades: ${err instanceof Error ? err.message : 'Unknown error'}` },
        { status: 500 }
      )
    }
  }

  if (trades.length === 0) {
    return NextResponse.json(
      { error: `No trades found for period: ${period}` },
      { status: 404 }
    )
  }

  // Build user message with trade data
  const tradeLines = trades.map((t) => ({
    date: new Date(t.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    symbol: t.symbol,
    direction: t.direction,
    result: t.result,
    pnl: t.profit_loss,
    risk_pct: t.risk_percent,
    reason: t.reason_for_entry || '(none given)',
    mistake: t.mistake || '(none identified)',
    lesson: t.lesson || '(none written)',
  }))

  const userMessage = `Analyze these ${period} trades. Total: ${trades.length}.

TRADE LOG:
${JSON.stringify(tradeLines, null, 2)}

Return the full JSON analysis. Reference actual trade symbols and dates. Identify patterns across multiple trades.`

  try {
    const openai = new OpenAI({ apiKey })

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 2000,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user',   content: userMessage },
      ],
    })

    const rawText = completion.choices[0]?.message?.content ?? ''
    if (!rawText) {
      return NextResponse.json({ error: 'Empty response from OpenAI' }, { status: 502 })
    }

    let analysis: Record<string, unknown>
    try {
      analysis = JSON.parse(rawText)
    } catch {
      return NextResponse.json(
        { error: 'OpenAI returned invalid JSON', raw: rawText.slice(0, 500) },
        { status: 502 }
      )
    }

    return NextResponse.json({ data: analysis })
  } catch (err) {
    // Handle OpenAI-specific errors
    if (err instanceof OpenAI.APIError) {
      return NextResponse.json(
        { error: `OpenAI API error: ${err.message}`, status: err.status },
        { status: err.status ?? 500 }
      )
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
