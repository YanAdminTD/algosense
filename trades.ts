// lib/trades.ts — Trade journal CRUD + realtime
import { supabase, safeQuery } from './supabase'
import type { Trade, TradeInsert, TradeUpdate, TradeStats, TradeFilters, ApiResponse } from '@/types/database'

const TABLE      = 'trades'       as const
const STATS_VIEW = 'trade_stats'  as const

export async function getTrades(filters: TradeFilters = {}): Promise<ApiResponse<Trade[]>> {
  const { symbol, direction, result, signal_id, from_date, to_date, limit = 100, offset = 0 } = filters

  let query = supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (symbol)    query = query.eq('symbol',    symbol)
  if (direction) query = query.eq('direction', direction)
  if (result)    query = query.eq('result',    result)
  if (signal_id) query = query.eq('signal_id', signal_id)
  if (from_date) query = query.gte('created_at', from_date)
  if (to_date)   query = query.lte('created_at', to_date)

  const { data, error } = await safeQuery<Trade[]>(query)
  if (error) return { data: null, error }
  return { data: data ?? [], error: null }
}

export async function getTradeById(id: string): Promise<ApiResponse<Trade>> {
  const { data, error } = await safeQuery<Trade>(
    supabase.from(TABLE).select('*').eq('id', id).single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'Trade not found' }
  return { data, error: null }
}

export async function getTradesForPeriod(fromDate: string, toDate: string) {
  return getTrades({
    from_date: `${fromDate}T00:00:00.000Z`,
    to_date:   `${toDate}T23:59:59.999Z`,
  })
}

export async function getTodaysTrades() {
  const today = new Date().toISOString().split('T')[0]
  return getTradesForPeriod(today, today)
}

export async function getWeeklyTrades() {
  const now = new Date()
  const day = now.getDay() || 7
  const mon = new Date(now)
  mon.setDate(now.getDate() - (day - 1))
  return getTradesForPeriod(mon.toISOString().split('T')[0], now.toISOString().split('T')[0])
}

export async function getTradeStats(): Promise<ApiResponse<TradeStats>> {
  const { data, error } = await safeQuery<TradeStats>(
    supabase.from(STATS_VIEW).select('*').single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'No stats found — log your first trade' }
  return { data, error: null }
}

export async function createTrade(payload: TradeInsert): Promise<ApiResponse<Trade>> {
  if (!payload.result) return { data: null, error: 'Trade result is required' }
  const sanitized: TradeInsert = {
    ...payload,
    profit_loss: payload.result === 'open' ? 0 : (payload.profit_loss ?? 0),
  }
  const { data, error } = await safeQuery<Trade>(
    supabase.from(TABLE).insert(sanitized).select().single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'Insert returned no data' }
  return { data, error: null }
}

export async function updateTrade(id: string, payload: TradeUpdate): Promise<ApiResponse<Trade>> {
  const { data, error } = await safeQuery<Trade>(
    supabase.from(TABLE).update(payload).eq('id', id).select().single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'Update returned no data' }
  return { data, error: null }
}

export async function closeTrade(id: string, result: Trade['result'], profitLoss: number, lesson?: string) {
  return updateTrade(id, { result, profit_loss: profitLoss, ...(lesson ? { lesson } : {}) })
}

export async function addTradeScreenshot(id: string, url: string) {
  return updateTrade(id, { screenshot_url: url })
}

export async function deleteTrade(id: string): Promise<ApiResponse<{ id: string }>> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) return { data: null, error: error.message }
  return { data: { id }, error: null }
}

export function subscribeToTrades(
  callback: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Trade | null; old: Partial<Trade> | null }) => void
) {
  const channel = supabase.channel('trades_changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, (payload) => {
      callback({
        eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
        new: payload.new as Trade | null,
        old: payload.old as Partial<Trade> | null,
      })
    })
    .subscribe()
  return () => { supabase.removeChannel(channel) }
}
