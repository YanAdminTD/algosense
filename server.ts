// lib/supabase/server.ts
// Server-side Supabase client (API routes, Server Components)
// Uses service_role key – bypasses RLS. NEVER import in browser code.
import { createClient } from '@supabase/supabase-js'

export function createServerClient() {
  const url     = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url)     throw new Error('[Supabase] NEXT_PUBLIC_SUPABASE_URL is not set')
  if (!service) throw new Error('[Supabase] SUPABASE_SERVICE_ROLE_KEY is not set (server only)')

  return createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
