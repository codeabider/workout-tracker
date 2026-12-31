/**
 * Demo mode: runs the production app against localStorage only, without an
 * account or any cloud sync. The flag is additive and separate from the synced
 * state document (`workout-tracker:v1`).
 */
const DEMO_KEY = 'workout-tracker:demo'

export function isDemoMode(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === '1'
  } catch {
    return false
  }
}

export function setDemoMode(enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem(DEMO_KEY, '1')
    else localStorage.removeItem(DEMO_KEY)
  } catch {
    // Demo still works for this page load if storage is unavailable.
  }
}
