import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

export const isSupabaseConfigured = Boolean(url && anonKey)
export const googleLoginEnabled = import.meta.env.VITE_GOOGLE_LOGIN === 'true'

let clientPromise: Promise<SupabaseClient | null> | null = null

/**
 * Lazily loads @supabase/supabase-js only when cloud auth or sync is actually
 * used. Local-only builds and demo mode never download the client chunk.
 */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null)
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }),
  )
  return clientPromise
}
