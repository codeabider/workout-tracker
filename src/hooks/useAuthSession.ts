import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabase, isSupabaseConfigured } from '../lib/supabase'

function clearAuthParamsFromUrl(): void {
  const url = new URL(window.location.href)
  let changed = false
  if (url.hash) {
    url.hash = ''
    changed = true
  }
  for (const key of ['code', 'error', 'error_code', 'error_description']) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key)
      changed = true
    }
  }
  if (changed) window.history.replaceState(null, '', url.pathname + url.search)
}

/**
 * Tracks the Supabase session. Pass `enabled = false` (demo mode) to skip auth
 * entirely — no getSession call, no listener, no network.
 */
export function useAuthSession(enabled = true) {
  const active = enabled && isSupabaseConfigured
  const [session, setSession] = useState<Session | null>(null)
  const [resolved, setResolved] = useState(!active)
  const [lastActive, setLastActive] = useState(active)

  // Reset/arm loading during render when auth is toggled (demo mode on/off).
  if (lastActive !== active) {
    setLastActive(active)
    setResolved(!active)
    if (!active) setSession(null)
  }

  useEffect(() => {
    if (!active) return
    let cancelled = false
    let unsubscribe: (() => void) | null = null

    getSupabase()
      .then((client) => {
        if (!client) {
          if (!cancelled) setResolved(true)
          return
        }
        if (cancelled) return
        client.auth
          .getSession()
          .then(({ data }) => {
            if (cancelled) return
            setSession(data.session)
            if (data.session) clearAuthParamsFromUrl()
            setResolved(true)
          })
          .catch(() => {
            if (!cancelled) setResolved(true)
          })

        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((_event, nextSession) => {
          if (cancelled) return
          setSession(nextSession)
          if (nextSession) clearAuthParamsFromUrl()
          setResolved(true)
        })
        unsubscribe = () => subscription.unsubscribe()
        if (cancelled) unsubscribe()
      })
      .catch(() => {
        if (!cancelled) setResolved(true)
      })

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [active])

  return {
    configured: isSupabaseConfigured,
    session: active ? session : null,
    loading: active && !resolved,
  }
}
