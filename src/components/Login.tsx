import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, KeyRound, LoaderCircle, Mail, MailCheck } from 'lucide-react'
import { googleLoginEnabled, supabase } from '../lib/supabase'
import type { Theme } from '../lib/theme'
import { primaryBtn, secondaryBtn } from '../lib/ui'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'

interface LoginProps {
  theme: Theme
  onToggleTheme: () => void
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

export function Login({ theme, onToggleTheme }: LoginProps) {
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
    if (!supabase) return
    setError(null)
    setGoogleLoading(true)
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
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
    if (!supabase) return
    const address = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    setSending(true)
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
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
    if (!supabase) return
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
      const { error: authError } = await supabase.auth.signInWithPassword({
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
    <div className="relative min-h-screen bg-gradient-to-b from-indigo-50 via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
        <Brand />
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 sm:p-8">
          {linkSentTo ? (
            <div className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                <MailCheck className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Check your email
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                We sent a sign-in link to{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {linkSentTo}
                </span>
                . Open it in this browser to finish signing in.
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
              <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Account
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Sign in to Workout Tracker
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Sign in to keep your schedule and logs synced across your devices.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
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
                    className={`${secondaryBtn} mt-6 w-full`}
                  >
                    {googleLoading ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <GoogleIcon />
                    )}
                    Continue with Google
                  </button>
                  <div className="my-5 flex items-center gap-3">
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      or
                    </span>
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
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
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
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
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
                  required
                />
                {mode === 'password' && (
                  <>
                    <label
                      htmlFor="login-password"
                      className="mt-4 block text-sm font-semibold text-slate-700 dark:text-slate-200"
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
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
                      required
                    />
                  </>
                )}
                <button type="submit" disabled={sending} className={`${primaryBtn} mt-4 w-full`}>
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
              <p className="mt-4 text-center text-xs text-slate-400 dark:text-slate-500">
                {mode === 'magic'
                  ? "No password needed — we'll email you a one-time sign-in link."
                  : 'Use a password you set from the account menu on a signed-in device.'}
              </p>
              <button
                type="button"
                onClick={switchMode}
                className="mx-auto mt-2 block text-xs font-semibold text-indigo-600 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400"
              >
                {mode === 'magic'
                  ? 'Sign in with password instead'
                  : 'Email me a magic link instead'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
