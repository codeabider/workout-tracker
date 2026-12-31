import type { AppState } from '../types'
import { normalizeState } from './storage'
import { getSupabase } from './supabase'

export interface RemoteState {
  state: AppState
  updatedAt: string
}

export type InitialSyncResolution =
  | { action: 'apply-remote'; remote: RemoteState }
  | { action: 'push-local'; updatedAt: string }
  | { action: 'none' }

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? null : ms
}

export function resolveInitialSync(
  local: AppState | null,
  localUpdatedAt: string | null,
  remote: RemoteState | null,
  now: string = new Date().toISOString(),
): InitialSyncResolution {
  const localMs = parseTime(localUpdatedAt)
  const remoteMs = remote ? parseTime(remote.updatedAt) : null

  if (remote && (!local || localMs === null || (remoteMs !== null && remoteMs >= localMs))) {
    return { action: 'apply-remote', remote }
  }
  if (local) {
    return {
      action: 'push-local',
      updatedAt: localMs !== null && localUpdatedAt ? localUpdatedAt : now,
    }
  }
  return { action: 'none' }
}

export function shouldApplyRemote(
  remote: RemoteState,
  lastRemoteUpdatedAt: string | null,
  hasPendingLocalChanges: boolean,
): boolean {
  if (hasPendingLocalChanges) return false
  const remoteMs = parseTime(remote.updatedAt)
  if (remoteMs === null) return false
  const lastMs = parseTime(lastRemoteUpdatedAt)
  return lastMs === null || remoteMs > lastMs
}

export async function fetchRemoteState(userId: string): Promise<RemoteState | null> {
  const supabase = await getSupabase()
  if (!supabase) return null
  const { data, error } = await supabase
    .from('tracker_state')
    .select('state, updated_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const state = normalizeState(data.state)
  const updatedAt = typeof data.updated_at === 'string' ? data.updated_at : null
  if (!state || !updatedAt) return null
  return { state, updatedAt }
}

export async function pushRemoteState(
  userId: string,
  state: AppState,
  updatedAt: string,
): Promise<void> {
  const supabase = await getSupabase()
  if (!supabase) return
  const { error } = await supabase
    .from('tracker_state')
    .upsert({ user_id: userId, state, updated_at: updatedAt }, { onConflict: 'user_id' })
  if (error) throw new Error(error.message)
}
