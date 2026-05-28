// lib/signals.ts — Signal CRUD + realtime
import { supabase, safeQuery } from './supabase'
import type { Signal, SignalInsert, SignalUpdate, SignalFilters, ApiResponse } from '@/types/database'

const TABLE = 'signals' as const

export async function getSignals(filters: SignalFilters = {}): Promise<ApiResponse<Signal[]>> {
  const { symbol, direction, status, limit = 50, offset = 0 } = filters

  let query = supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (symbol)    query = query.eq('symbol',    symbol)
  if (direction) query = query.eq('direction', direction)
  if (status)    query = query.eq('status',    status)

  const { data, error } = await safeQuery<Signal[]>(query)
  if (error) return { data: null, error }
  return { data: data ?? [], error: null }
}

export async function getActiveSignals(symbol?: Signal['symbol']): Promise<ApiResponse<Signal[]>> {
  return getSignals({ status: 'active', symbol, limit: 20 })
}

export async function getSignalById(id: string): Promise<ApiResponse<Signal>> {
  const { data, error } = await safeQuery<Signal>(
    supabase.from(TABLE).select('*').eq('id', id).single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'Signal not found' }
  return { data, error: null }
}

export async function createSignal(payload: SignalInsert): Promise<ApiResponse<Signal>> {
  if (payload.direction !== 'WAIT' && payload.risk_reward !== null && (payload.risk_reward ?? 0) < 2.0) {
    return { data: null, error: `RR ${payload.risk_reward} is below minimum 1:2 per trading rules` }
  }
  const { data, error } = await safeQuery<Signal>(
    supabase.from(TABLE).insert(payload).select().single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'Insert returned no data' }
  return { data, error: null }
}

export async function updateSignal(id: string, payload: SignalUpdate): Promise<ApiResponse<Signal>> {
  const { data, error } = await safeQuery<Signal>(
    supabase.from(TABLE).update(payload).eq('id', id).select().single()
  )
  if (error) return { data: null, error }
  if (!data)  return { data: null, error: 'Update returned no data' }
  return { data, error: null }
}

export async function expireSignal(id: string)    { return updateSignal(id, { status: 'expired',     expires_at: new Date().toISOString() }) }
export async function triggerSignal(id: string)   { return updateSignal(id, { status: 'triggered'  }) }
export async function invalidateSignal(id: string, reason: string) { return updateSignal(id, { status: 'invalidated', invalidation: reason }) }

export async function deleteSignal(id: string): Promise<ApiResponse<{ id: string }>> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) return { data: null, error: error.message }
  return { data: { id }, error: null }
}

export function subscribeToSignals(
  callback: (payload: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Signal | null; old: Partial<Signal> | null }) => void
) {
  const channel = supabase.channel('signals_changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, (payload) => {
      callback({
        eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
        new: payload.new as Signal | null,
        old: payload.old as Partial<Signal> | null,
      })
    })
    .subscribe()
  return () => { supabase.removeChannel(channel) }
}
