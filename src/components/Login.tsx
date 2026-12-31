import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, KeyRound, LoaderCircle, Mail, MailCheck, Sparkles } from 'lucide-react'
import { getSupabase, googleLoginEnabled } from '../lib/supabase'
import type { Theme } from '../lib/theme'
import { field, primaryBtn, secondaryBtn } from '../lib/ui'
import { AmbientBackdrop } from './AmbientBackdrop'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'

interface LoginProps {
  theme: Theme
  onToggleTheme: () => void
  /** Enter the app in localStorage-only demo mode (no account, no cloud sync). */
  onTryDemo: () => void
}

const ERROR_KEYS = ['error', 'error_code', 'error_description'] as const

function readAuthError(): string | null {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const search = new URLSearchParams(window.location.search)
  const description =
    hash.get('error_description') ??
    search.get('error_description') ??
    hash.get('error') ??
    search.get('error')
  return description ? description.replace(/\+/g, ' ') : null
}

function clearAuthErrorFromUrl(): void {
  const url = new URL(window.location.href)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const hasHashError = ERROR_KEYS.some((key) => hash.has(key))
  let changed = false
  if (hasHashError) {
    url.hash = ''
    changed = true
  }
  for (const key of ERROR_KEYS) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key)
      changed = true
    }
  }
  if (changed) window.history.replaceState(null, '', url.pathname + url.search)
}

function getRedirectUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString()
}

function describeAuthError(message: string): string {
  if (/rate limit/i.test(message)) {
    return 'Email rate limit reached. Supabase’s built-in email sender allows 2 sign-in emails per hour. Use password sign-in instead, or wait about an hour.'
  }
  if (/invalid login credentials/i.test(message)) {
    return 'Incorrect email or password.'
  }
  return message
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.8.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  )
}

export function Login({ theme, onToggleTheme, onTryDemo }: LoginProps) {
  const [mode, setMode] = useState<'magic' | 'password'>('magic')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(() => readAuthError())

  useEffect(() => {
    clearAuthErrorFromUrl()
  }, [])

  async function handleGoogle() {
    setError(null)
    setGoogleLoading(true)
    try {
      const client = await getSupabase()
      if (!client) throw new Error('unavailable')
      const { error: authError } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: getRedirectUrl() },
      })
      if (authError) {
        setError(authError.message)
        setGoogleLoading(false)
      }
    } catch {
      setError('Could not reach the sign-in service. Check your connection and try again.')
      setGoogleLoading(false)
    }
  }

  async function handleMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    setSending(true)
    try {
      const client = await getSupabase()
      if (!client) throw new Error('unavailable')
      const { error: authError } = await client.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: getRedirectUrl() },
      })
      if (authError) {
        setError(describeAuthError(authError.message))
        return
      }
      setLinkSentTo(address)
    } catch {
      setError('Could not reach the sign-in service. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  async function handlePasswordSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    setError(null)
    setSending(true)
    try {
      const client = await getSupabase()
      if (!client) throw new Error('unavailable')
      const { error: authError } = await client.auth.signInWithPassword({
        email: address,
        password,
      })
      if (authError) {
        setError(describeAuthError(authError.message))
      }
    } catch {
      setError('Could not reach the sign-in service. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  function switchMode() {
    setMode((current) => (current === 'magic' ? 'password' : 'magic'))
    setError(null)
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <AmbientBackdrop />
      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12 sm:py-16">
        <Brand />
        <div className="rounded-[32px] border border-line/70 bg-surface p-6 shadow-lift sm:p-8">
          {linkSentTo ? (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] bg-pastel-recovery/50 text-data-recovery">
                <MailCheck className="h-7 w-7" />
              </span>
              <h1 className="mt-4 font-stat text-[28px] font-bold tracking-[-0.005em] text-ink">
                Check your email
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                We sent a sign-in link to{' '}
                <span className="font-semibold text-ink">{linkSentTo}</span>. Open it in this
                browser to finish signing in.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLinkSentTo(null)
                  setError(null)
                }}
                className={`${secondaryBtn} mt-6 w-full`}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-stat text-[30px] font-bold leading-[1.05] tracking-[-0.005em] text-ink sm:text-[36px]">
                Sign in to Workout Tracker
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                Sign in to keep your schedule and logs synced across your devices.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-2xl border border-data-weight/25 bg-pastel-weight/40 px-4 py-3 text-[13px] leading-relaxed text-data-weight"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {googleLoginEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={googleLoading}
                    className={`${secondaryBtn} mt-6 w-full py-3`}
                  >
                    {googleLoading ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <GoogleIcon />
                    )}
                    Continue with Google
                  </button>
                  <div className="my-5 flex items-center gap-3">
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-3">
                      or
                    </span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                </>
              )}

              <form
                onSubmit={(event) =>
                  void (mode === 'magic'
                    ? handleMagicLink(event)
                    : handlePasswordSignIn(event))
                }
                className={googleLoginEnabled ? '' : 'mt-6'}
                noValidate
              >
                <label
                  htmlFor="login-email"
                  className="block text-[13px] font-semibold text-ink"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={`${field} mt-1.5`}
                  required
                />
                {mode === 'password' && (
                  <>
                    <label
                      htmlFor="login-password"
                      className="mt-4 block text-[13px] font-semibold text-ink"
                    >
                      Password
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={`${field} mt-1.5`}
                      required
                    />
                  </>
                )}
                <button type="submit" disabled={sending} className={`${primaryBtn} mt-5 w-full py-3`}>
                  {sending ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : mode === 'magic' ? (
                    <Mail className="h-4 w-4" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  {mode === 'magic' ? 'Send magic link' : 'Sign in with password'}
                </button>
              </form>
              <p className="mt-4 text-center text-xs leading-relaxed text-ink-3">
                {mode === 'magic'
                  ? "No password needed — we'll email you a one-time sign-in link."
                  : 'Use a password you set from the account menu on a signed-in device.'}
              </p>
              <button
                type="button"
                onClick={switchMode}
                className="mx-auto mt-2.5 block rounded-lg text-xs font-semibold text-accent underline-offset-4 transition hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {mode === 'magic'
                  ? 'Sign in with password instead'
                  : 'Email me a magic link instead'}
              </button>

              <div className="mt-6 border-t border-line/70 pt-5">
                <button
                  type="button"
                  onClick={onTryDemo}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-data-strength/25 bg-pastel-strength/45 px-5 py-2.5 text-sm font-semibold text-ink shadow-card transition duration-200 hover:bg-pastel-strength/70 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <Sparkles className="h-4 w-4 text-data-strength" aria-hidden="true" />
                  Try demo — no sign-in
                </button>
                <p className="mt-2 text-center text-xs leading-relaxed text-ink-3">
                  Explore the tracker right away. Data stays in this browser.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
