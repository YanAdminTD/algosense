// lib/supabase/helpers.ts
// Shared query helpers. Import these — never import supabase-js directly.
import { supabase } from './client'

/**
 * Wraps any awaitable Supabase query (PostgrestBuilder or Promise)
 * and normalises the error to a plain string.
 */
export async function safeQuery<T>(
  query: PromiseLike<{ data: T | null; error: { message: string } | null }>
): Promise<{ data: T | null; error: string | null }> {
  try {
    const { data, error } = await query
    return { data: data ?? null, error: error ? error.message : null }
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) return null
  return user
}

export async function requireUserId(): Promise<string> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  return user.id
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signUp(email: string, password: string) {
  return supabase.auth.signUp({ email, password })
}

export async function signOut() {
  return supabase.auth.signOut()
}
