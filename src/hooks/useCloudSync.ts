import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { loadState, loadUpdatedAt, saveUpdatedAt } from '../lib/storage'
import {
  fetchRemoteState,
  pushRemoteState,
  resolveInitialSync,
  shouldApplyRemote,
} from '../lib/sync'
import type { AppState } from '../types'

export type SyncPhase = 'idle' | 'loading' | 'ready' | 'error'
export type SyncStatus = 'synced' | 'syncing' | 'error'

interface PendingPush {
  state: AppState
  json: string
  updatedAt: string
}

interface UseCloudSyncOptions {
  enabled: boolean
  userId: string | null
  state: AppState | null
  setState: Dispatch<SetStateAction<AppState | null>>
}

const PUSH_DEBOUNCE_MS = 700
const RETRY_DELAY_MS = 5000
const PULL_INTERVAL_MS = 60000

export function useCloudSync({ enabled, userId, state, setState }: UseCloudSyncOptions) {
  const [phase, setPhase] = useState<SyncPhase>(enabled ? 'loading' : 'idle')
  const [status, setStatus] = useState<SyncStatus>('synced')
  const [retryNonce, setRetryNonce] = useState(0)

  const syncKey = `${enabled ? 'on' : 'off'}:${userId ?? 'none'}:${retryNonce}`
  const [lastSyncKey, setLastSyncKey] = useState(syncKey)
  if (lastSyncKey !== syncKey) {
    setLastSyncKey(syncKey)
    if (!enabled) {
      setPhase('idle')
      setStatus('synced')
    } else if (!userId) {
      setPhase('loading')
      setStatus('synced')
    } else {
      setPhase('loading')
      setStatus('syncing')
    }
  }

  const uidRef = useRef<string | null>(null)
  const lastRemoteJsonRef = useRef<string | null>(null)
  const lastRemoteUpdatedAtRef = useRef<string | null>(null)
  const pendingRef = useRef<PendingPush | null>(null)
  const dirtyRef = useRef(false)
  const pushingRef = useRef(false)
  const pushTimerRef = useRef<number | null>(null)
  const retryTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current)
      pushTimerRef.current = null
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  const flushPush = useCallback(async function flush(uid: string) {
    if (pushingRef.current || uidRef.current !== uid) return
    pushingRef.current = true
    try {
      while (pendingRef.current && uidRef.current === uid) {
        const pending = pendingRef.current
        setStatus('syncing')
        try {
          await pushRemoteState(uid, pending.state, pending.updatedAt)
        } catch {
          if (uidRef.current !== uid) return
          setStatus('error')
          if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current)
          retryTimerRef.current = window.setTimeout(() => {
            retryTimerRef.current = null
            void flush(uid)
          }, RETRY_DELAY_MS)
          return
        }
        if (uidRef.current !== uid) return
        if (pendingRef.current === pending) {
          pendingRef.current = null
          lastRemoteJsonRef.current = pending.json
          lastRemoteUpdatedAtRef.current = pending.updatedAt
          dirtyRef.current = false
          setStatus('synced')
        }
      }
    } finally {
      pushingRef.current = false
    }
  }, [])

  // Reset and load/push state whenever the signed-in user changes (or retry is requested).
  useEffect(() => {
    clearTimers()
    pendingRef.current = null
    dirtyRef.current = false
    lastRemoteJsonRef.current = null
    lastRemoteUpdatedAtRef.current = null

    if (!enabled || !userId) {
      uidRef.current = null
      return
    }

    const uid = userId
    let cancelled = false
    uidRef.current = uid

    async function runInitialSync() {
      try {
        const remote = await fetchRemoteState(uid)
        if (cancelled) return
        const local = loadState()
        const localUpdatedAt = loadUpdatedAt()
        const resolution = resolveInitialSync(local, localUpdatedAt, remote)

        if (resolution.action === 'apply-remote') {
          lastRemoteJsonRef.current = JSON.stringify(resolution.remote.state)
          lastRemoteUpdatedAtRef.current = resolution.remote.updatedAt
          saveUpdatedAt(resolution.remote.updatedAt)
          setState(resolution.remote.state)
        } else if (resolution.action === 'push-local' && local) {
          await pushRemoteState(uid, local, resolution.updatedAt)
          if (cancelled) return
          lastRemoteJsonRef.current = JSON.stringify(local)
          lastRemoteUpdatedAtRef.current = resolution.updatedAt
          saveUpdatedAt(resolution.updatedAt)
        } else {
          lastRemoteJsonRef.current = null
          lastRemoteUpdatedAtRef.current = null
        }

        if (cancelled) return
        dirtyRef.current = false
        pendingRef.current = null
        setStatus('synced')
        setPhase('ready')
      } catch {
        if (cancelled) return
        setStatus('error')
        setPhase('error')
      }
    }

    void runInitialSync()

    return () => {
      cancelled = true
    }
  }, [enabled, userId, retryNonce, setState, clearTimers])

  // Push local edits while signed in.
  useEffect(() => {
    if (!enabled || phase !== 'ready' || !userId || !state) return
    const json = JSON.stringify(state)
    if (json === lastRemoteJsonRef.current) return

    const updatedAt = new Date().toISOString()
    saveUpdatedAt(updatedAt)
    dirtyRef.current = true
    pendingRef.current = { state, json, updatedAt }
    setStatus('syncing')

    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
    if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current)
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null
      void flushPush(userId)
    }, PUSH_DEBOUNCE_MS)
  }, [enabled, phase, userId, state, flushPush])

  const pullRemote = useCallback(async () => {
    const uid = uidRef.current
    if (!uid || dirtyRef.current || pushingRef.current || pendingRef.current) return
    try {
      const remote = await fetchRemoteState(uid)
      if (
        !remote ||
        uidRef.current !== uid ||
        dirtyRef.current ||
        pushingRef.current ||
        pendingRef.current
      ) {
        return
      }
      if (!shouldApplyRemote(remote, lastRemoteUpdatedAtRef.current, false)) return
      lastRemoteJsonRef.current = JSON.stringify(remote.state)
      lastRemoteUpdatedAtRef.current = remote.updatedAt
      saveUpdatedAt(remote.updatedAt)
      setState(remote.state)
    } catch {
      // Keep local state; the next focus, reconnect, or interval retries.
    }
  }, [setState])

  // Pull changes made on other devices whenever the app regains attention or comes online.
  useEffect(() => {
    if (!enabled || phase !== 'ready' || !userId) return

    const onFocus = () => {
      void pullRemote()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void pullRemote()
    }
    const onOnline = () => {
      if (uidRef.current && pendingRef.current) void flushPush(uidRef.current)
      void pullRemote()
    }

    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    const interval = window.setInterval(onFocus, PULL_INTERVAL_MS)

    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(interval)
    }
  }, [enabled, phase, userId, pullRemote, flushPush])

  useEffect(() => clearTimers, [clearTimers])

  const retry = useCallback(() => setRetryNonce((value) => value + 1), [])

  return { phase, status, retry }
}
