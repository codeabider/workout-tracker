import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CalendarRange,
  ChartNoAxesColumnIncreasing,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Grid3x3,
  LoaderCircle,
  Rows3,
  Settings2,
  Upload,
  Trophy,
  UserRound,
  X,
} from 'lucide-react'
import { AccountMenu } from './components/AccountMenu'
import { AmbientBackdrop } from './components/AmbientBackdrop'
import { Brand } from './components/Brand'
import { DemoExitButton } from './components/DemoExitButton'
import { DayView } from './components/DayView'
import { HistoryRangeControl } from './components/HistoryRangeControl'
import { Login } from './components/Login'
import { BodyDayView } from './components/BodyDayView'
import { MonthCalendar } from './components/MonthCalendar'
import { MobileHeaderMenu } from './components/MobileHeaderMenu'
import { ProfileForm } from './components/ProfileForm'
import { SectionTabs, type TrackerSection } from './components/SectionTabs'
import { Setup, type SetupResult } from './components/Setup'
import { SyncScreen } from './components/SyncScreen'
import { ThemeToggle } from './components/ThemeToggle'
import { WeekCalendar } from './components/WeekCalendar'
import { YearCalendar } from './components/YearCalendar'
import { useAuthSession } from './hooks/useAuthSession'
import { useCloudSync } from './hooks/useCloudSync'
import { useDialog } from './hooks/useDialog'
import {
  MON_FIRST,
  addDays,
  formatDateCompact,
  formatDateLong,
  formatMonthYear,
  formatWeekRange,
  formatWeekRangeShort,
  startOfWeek,
  toISO,
} from './lib/date'
import {
  addPlanType,
  dailyRecoveryWalkItems,
  mergeDayPlans,
  removePlanType,
  setPlanForType,
  sortLogSections,
  sortPlans,
} from './lib/plans'
import { isDemoMode, setDemoMode } from './lib/demo'
import { formatMetric, weightModeLabel } from './lib/format'
import { detectNewPrs, type NewPr } from './lib/progression'
import { DEFAULT_HISTORY_RANGE, type HistoryRange } from './lib/range'
import { clearState, loadState, saveState } from './lib/storage'
import { getSupabase } from './lib/supabase'
import { applyTheme, getInitialTheme, type Theme } from './lib/theme'
import { chipBtnSm, iconBtn, secondaryBtnSm } from './lib/ui'
import type {
  AppState,
  BodyMeasurements,
  BodyProfile,
  DayPlan,
  DayTab,
  DayType,
  MeasurementUnit,
  PlanItem,
  WorkoutLog,
} from './types'
import {
  isEmptyMeasurements,
  profileNeedsPrompt,
  profileNeedsSetup,
  type BodyFatMethod,
} from './lib/measurements'
import {
  mergeMeasurementEntries,
  mergeWeightEntries,
  type ImportMode,
  type MeasurementImportEntry,
  type WeightImportEntry,
} from './lib/import'

interface ModalRequest {
  date: Date
  initialTab?: DayTab
}

// Heavier, less frequent surfaces load on demand so the initial route stays small.
const WorkoutProgress = lazy(() =>
  import('./components/WorkoutProgress').then((module) => ({ default: module.WorkoutProgress })),
)
const BodyTrends = lazy(() =>
  import('./components/BodyTrends').then((module) => ({ default: module.BodyTrends })),
)
const DayModal = lazy(() =>
  import('./components/DayModal').then((module) => ({ default: module.DayModal })),
)
const ImportDataDialog = lazy(() =>
  import('./components/ImportDataDialog').then((module) => ({ default: module.ImportDataDialog })),
)
const ProfilePrompt = lazy(() =>
  import('./components/ProfilePrompt').then((module) => ({ default: module.ProfilePrompt })),
)

function DialogLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="status" aria-live="polite">
      <div className="anim-fade-in absolute inset-0 bg-black/50 dark:bg-black/75" aria-hidden="true" />
      <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink shadow-pop">
        <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
        <span className="sr-only">Loading…</span>
      </span>
    </div>
  )
}

function ProgressLoading() {
  return (
    <div role="status" aria-live="polite" className="grid gap-5 lg:grid-cols-2">
      <div className="h-72 animate-pulse rounded-[28px] bg-surface-2" aria-hidden="true" />
      <div className="h-72 animate-pulse rounded-[28px] bg-surface-2" aria-hidden="true" />
      <span className="sr-only">Loading progress charts…</span>
    </div>
  )
}

const VIEWS = [
  { id: 'day', label: 'Day', Icon: CalendarDays },
  { id: 'week', label: 'Week', Icon: Rows3 },
  { id: 'month', label: 'Month', Icon: Grid3x3 },
  { id: 'year', label: 'Year', Icon: CalendarRange },
  { id: 'progress', label: 'Progress', Icon: ChartNoAxesColumnIncreasing },
] as const

type View = (typeof VIEWS)[number]['id']

const EMPTY_STATE: AppState = {
  workoutDays: [],
  plans: {},
  datePlans: {},
  logs: {},
  bodyWeights: {},
  bodyMeasurements: {},
  measurementUnit: 'cm',
}

function typesForSchedule(state: AppState): Record<number, DayType[]> {
  const types: Record<number, DayType[]> = {}
  for (const day of state.workoutDays) {
    const planned = sortPlans(state.plans[day] ?? []).map((plan) => plan.type)
    types[day] = planned.length > 0 ? planned : ['strength']
  }
  return types
}

function ensureWorkoutDay(days: number[], weekday: number): number[] {
  if (days.includes(weekday)) return days
  return MON_FIRST.filter((day) => day === weekday || days.includes(day))
}

function recoveryPlanItems(seedWalk: boolean | undefined, type: DayType): PlanItem[] {
  return seedWalk && type === 'recovery' ? dailyRecoveryWalkItems() : []
}

function createInitialState(result: SetupResult, previous?: AppState | null): AppState {
  const plans: Record<number, DayPlan[]> = {}
  for (const day of result.workoutDays) {
    const types = result.types[day]?.length ? result.types[day] : (['strength'] as DayType[])
    plans[day] = sortPlans(
      types.map((type) => ({
        type,
        items: recoveryPlanItems(result.dailyRecoveryWalk, type),
      })),
    )
  }
  return {
    workoutDays: result.workoutDays,
    plans,
    datePlans: previous?.datePlans ?? {},
    logs: previous?.logs ?? {},
    bodyWeights: previous?.bodyWeights ?? {},
    bodyMeasurements: previous?.bodyMeasurements ?? {},
    measurementUnit: previous?.measurementUnit ?? 'cm',
    bodyFatMethod: previous?.bodyFatMethod ?? 'navy',
    ...(previous?.profile ? { profile: previous.profile } : {}),
  }
}

function applySchedule(current: AppState, result: SetupResult): AppState {
  const plans: Record<number, DayPlan[]> = {}
  for (const day of result.workoutDays) {
    const nextTypes = result.types[day]?.length
      ? result.types[day]
      : (['strength'] as DayType[])
    const existing = current.plans[day] ?? []
    const nextPlans = nextTypes.map((type) => {
      const existingPlan = existing.find((plan) => plan.type === type)
      if (!existingPlan) {
        return { type, items: recoveryPlanItems(result.dailyRecoveryWalk, type) }
      }
      if (
        result.dailyRecoveryWalk &&
        type === 'recovery' &&
        existingPlan.items.length === 0
      ) {
        return { type, items: dailyRecoveryWalkItems() }
      }
      return existingPlan
    })
    plans[day] = sortPlans(nextPlans)
  }
  return { ...current, workoutDays: result.workoutDays, plans }
}

export default function App() {
  const [demoMode, setDemoModeFlag] = useState(() => isDemoMode())
  // Demo mode never touches auth/sync: it behaves like the local-only build.
  const { configured, session, loading: authLoading } = useAuthSession(!demoMode)
  const [state, setState] = useState<AppState | null>(() => loadState())
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme())
  const [view, setView] = useState<View>('week')
  const [section, setSection] = useState<TrackerSection>('workout')
  const [historyRange, setHistoryRange] = useState<HistoryRange>(DEFAULT_HISTORY_RANGE)
  const [daySection, setDaySection] = useState<TrackerSection>('workout')
  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  })
  const [modal, setModal] = useState<ModalRequest | null>(null)
  const [editingSchedule, setEditingSchedule] = useState(false)
  const [editingProfile, setEditingProfile] = useState(false)
  const [importing, setImporting] = useState(false)
  const [prToast, setPrToast] = useState<NewPr[] | null>(null)

  const userId = demoMode ? null : (session?.user.id ?? null)
  const cloudSyncEnabled = configured && !demoMode
  const {
    phase: syncPhase,
    status: syncStatus,
    retry: retrySync,
  } = useCloudSync({ enabled: cloudSyncEnabled, userId, state, setState })

  useEffect(() => {
    if (state) saveState(state)
  }, [state])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (!prToast) return
    const timer = window.setTimeout(() => setPrToast(null), 8000)
    return () => window.clearTimeout(timer)
  }, [prToast])

  const weekStart = useMemo(() => startOfWeek(anchorDate), [anchorDate])
  const profileDialogRef = useDialog<HTMLDivElement>(() => setEditingProfile(false), {
    active: editingProfile,
  })
  const scheduleDialogRef = useDialog<HTMLDivElement>(() => setEditingSchedule(false), {
    active: editingSchedule,
  })

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  function enterDemoMode() {
    setDemoMode(true)
    setDemoModeFlag(true)
  }

  function exitDemoMode() {
    setDemoMode(false)
    setDemoModeFlag(false)
    setModal(null)
    setEditingSchedule(false)
    setEditingProfile(false)
    setImporting(false)
    setPrToast(null)
  }

  async function handleSignOut() {
    try {
      const client = await getSupabase()
      await client?.auth.signOut({ scope: 'local' })
    } catch {
      // Clear local data even if the sign-out request fails.
    }
    clearState()
    setState(null)
    setModal(null)
    setEditingSchedule(false)
    setEditingProfile(false)
    setPrToast(null)
  }

  function handleDeleteAllData() {
    setState(EMPTY_STATE)
    setModal(null)
    setEditingSchedule(false)
    setEditingProfile(false)
    setPrToast(null)
  }

  function saveBodyMeasurements(iso: string, measurements: BodyMeasurements | null) {
    setState((current) => {
      if (!current) return current
      const bodyMeasurements = { ...(current.bodyMeasurements ?? {}) }
      if (!measurements || Object.keys(measurements).length === 0) delete bodyMeasurements[iso]
      else bodyMeasurements[iso] = measurements
      return { ...current, bodyMeasurements }
    })
  }

  function changeBodyFatMethod(method: BodyFatMethod) {
    setState((current) => (current ? { ...current, bodyFatMethod: method } : current))
  }

  function changeMeasurementUnit(unit: MeasurementUnit) {
    setState((current) => (current ? { ...current, measurementUnit: unit } : current))
  }

  function saveProfile(profile: BodyProfile) {
    setState((current) => {
      if (!current) return current
      const next: BodyProfile = {}
      if (profile.sex) next.sex = profile.sex
      if (profile.age !== undefined) next.age = profile.age
      if (profile.heightCm !== undefined) next.heightCm = profile.heightCm
      if (profile.hipCm !== undefined) next.hipCm = profile.hipCm
      if (profile.promptDismissed) next.promptDismissed = true
      return Object.keys(next).length > 0 ? { ...current, profile: next } : { ...current, profile: undefined }
    })
  }

  function importWeights(entries: WeightImportEntry[], mode: ImportMode) {
    const { next, stats } = mergeWeightEntries(state?.bodyWeights ?? {}, entries, mode)
    setState((current) => (current ? { ...current, bodyWeights: next } : current))
    return stats
  }

  function importMeasurements(
    entries: MeasurementImportEntry[],
    mode: ImportMode,
    unit: MeasurementUnit,
  ) {
    // Entries already carry canonical cm (the dialog converts from `unit`);
    // `unit` is accepted for symmetry/debugging, not needed for the merge.
    void unit
    const { next, stats } = mergeMeasurementEntries(state?.bodyMeasurements ?? {}, entries, mode)
    setState((current) => (current ? { ...current, bodyMeasurements: next } : current))
    return stats
  }

  function skipProfilePrompt() {
    saveProfile({ ...(state?.profile ?? {}), promptDismissed: true })
  }

  function saveBodyWeight(iso: string, weight: number | null) {
    setState((current) => {
      if (!current) return current
      const bodyWeights = { ...(current.bodyWeights ?? {}) }
      if (weight === null) delete bodyWeights[iso]
      else bodyWeights[iso] = weight
      return { ...current, bodyWeights }
    })
  }

  if (!demoMode && configured && authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <LoaderCircle className="h-6 w-6 animate-spin text-accent" aria-label="Loading" />
      </div>
    )
  }

  if (!demoMode && configured && !session) {
    return <Login theme={theme} onToggleTheme={toggleTheme} onTryDemo={enterDemoMode} />
  }

  if (!demoMode && configured && session && syncPhase !== 'ready') {
    return (
      <SyncScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        error={syncPhase === 'error'}
        email={session.user.email}
        onRetry={retrySync}
        onSignOut={() => void handleSignOut()}
      />
    )
  }

  if (!state || state.workoutDays.length === 0) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-canvas">
        <AmbientBackdrop />
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-6">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          {configured && demoMode && <DemoExitButton onExit={exitDemoMode} />}
          {configured && session && !demoMode && (
            <AccountMenu
              email={session.user.email ?? 'Account'}
              status={syncStatus}
              onSignOut={() => void handleSignOut()}
              onDeleteAllData={handleDeleteAllData}
            />
          )}
        </div>
        <div className="relative mx-auto max-w-xl px-4 py-9 sm:py-16">
          <Brand />
          <Setup
            onComplete={(result) => setState((current) => createInitialState(result, current))}
          />
        </div>
      </div>
    )
  }

  const workoutDays = state.workoutDays
  const periodLabel =
    view === 'week'
      ? formatWeekRange(weekStart, addDays(weekStart, 6))
      : view === 'month'
        ? formatMonthYear(anchorDate)
        : view === 'year'
          ? `${anchorDate.getFullYear()}`
          : view === 'progress'
            ? 'Progress'
            : formatDateLong(anchorDate)
  const shortPeriodLabel =
    view === 'week'
      ? formatWeekRangeShort(weekStart, addDays(weekStart, 6))
      : view === 'day'
        ? formatDateCompact(anchorDate)
        : periodLabel

  function shiftPeriod(direction: -1 | 1) {
    if (view === 'day') {
      setAnchorDate((current) => addDays(current, direction))
    } else if (view === 'week') {
      setAnchorDate((current) => addDays(current, direction * 7))
    } else if (view === 'month') {
      setAnchorDate(
        (current) => new Date(current.getFullYear(), current.getMonth() + direction, 1),
      )
    } else if (view === 'year') {
      setAnchorDate(
        (current) => new Date(current.getFullYear() + direction, current.getMonth(), 1),
      )
    }
    // Progress has no period to shift.
  }

  function goToToday() {
    const now = new Date()
    setAnchorDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
  }

  function openDay(date: Date, initialTab?: DayTab) {
    setModal({ date, initialTab })
  }

  const openIso = modal ? toISO(modal.date) : null
  const openWeekday = modal ? modal.date.getDay() : null
  const openLog = openIso !== null ? state.logs[openIso] : undefined
  const openPlans = openWeekday !== null ? (state.plans[openWeekday] ?? []) : []
  const openDatePlans = openIso !== null ? (state.datePlans?.[openIso] ?? []) : []

  const dayIso = toISO(anchorDate)
  const dayWeekday = anchorDate.getDay()
  const dayDatePlans = state.datePlans?.[dayIso] ?? []
  const dayPlans = mergeDayPlans(state.plans[dayWeekday] ?? [], dayDatePlans)
  const dayLog = state.logs[dayIso]
  const dayHasWorkout =
    workoutDays.includes(dayWeekday) || Boolean(dayLog) || dayDatePlans.length > 0
  const dayHasBody =
    state.bodyWeights[dayIso] !== undefined ||
    !isEmptyMeasurements(state.bodyMeasurements?.[dayIso])
  const measurementUnit = state.measurementUnit ?? 'cm'

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-canvas sm:bg-canvas/85 sm:backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] text-on-brand shadow-brand">
              <Dumbbell className="h-[18px] w-[18px]" strokeWidth={2.4} />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <p className="truncate font-stat text-[19px] font-bold leading-tight tracking-[0.005em] text-ink sm:text-[18px]">
                  Workout Tracker
                </p>
                {configured && demoMode && (
                  <span className="shrink-0 rounded-full bg-pastel-strength/70 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-data-strength md:hidden">
                    Demo
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] font-medium text-ink-3 sm:mt-0">
                {workoutDays.length} day{workoutDays.length === 1 ? '' : 's'} a week
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => setImporting(true)}
              className={chipBtnSm}
            >
              <Upload className="h-4 w-4" />
              Import
            </button>
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className={`${chipBtnSm} relative`}
              aria-label={
                profileNeedsSetup(state.profile) ? 'Profile — add sex, age and height' : 'Profile'
              }
            >
              <UserRound className="h-4 w-4" />
              Profile
              {profileNeedsSetup(state.profile) && (
                <span
                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-data-strength ring-2 ring-canvas"
                  aria-hidden="true"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setEditingSchedule(true)}
              className={chipBtnSm}
            >
              <Settings2 className="h-4 w-4" />
              Edit schedule
            </button>
            <span className="mx-0.5 h-5 w-px bg-line/70" aria-hidden="true" />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            {configured && demoMode && <DemoExitButton onExit={exitDemoMode} />}
            {configured && session && !demoMode && (
              <AccountMenu
                email={session.user.email ?? 'Account'}
                status={syncStatus}
                onSignOut={() => void handleSignOut()}
                onDeleteAllData={handleDeleteAllData}
              />
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {configured && session && !demoMode && (
              <AccountMenu
                email={session.user.email ?? 'Account'}
                status={syncStatus}
                onSignOut={() => void handleSignOut()}
                onDeleteAllData={handleDeleteAllData}
              />
            )}
            <MobileHeaderMenu
              theme={theme}
              needsProfileSetup={profileNeedsSetup(state.profile)}
              demoMode={configured && demoMode}
              onExitDemo={exitDemoMode}
              onToggleTheme={toggleTheme}
              onImport={() => setImporting(true)}
              onEditProfile={() => setEditingProfile(true)}
              onEditSchedule={() => setEditingSchedule(true)}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pb-10 pt-5 sm:px-6 sm:pt-8 max-sm:pb-32">
        <div className="mb-5 flex flex-col gap-3.5 sm:mb-7 xl:flex-row xl:items-end xl:justify-between">
          {view === 'progress' ? (
            <div className="min-w-0">
              <h1 className="font-stat text-[34px] font-bold leading-none tracking-[-0.005em] text-ink sm:text-[42px]">
                Progress
              </h1>
              <p className="mt-2 hidden text-[13px] text-ink-2 sm:block">
                {section === 'body'
                  ? 'Weight, measurements, and body fat'
                  : 'Strength trends, activity mix and personal records'}
              </p>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2 xl:gap-2.5">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous"
                className={iconBtn}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1 px-0.5 text-center sm:px-1 xl:flex-none xl:px-2">
                <h1 className="text-balance font-stat text-[22px] font-bold leading-tight tracking-[-0.005em] text-ink sm:text-[32px] lg:text-[34px]">
                  <span className="sm:hidden">{shortPeriodLabel}</span>
                  <span className="hidden sm:inline">{periodLabel}</span>
                </h1>
              </div>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next"
                className={iconBtn}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className={`${chipBtnSm} h-11 shrink-0 px-2.5 text-xs sm:hidden`}
              >
                Today
              </button>
            </div>
          )}

          <div
            className={`flex items-center gap-2 max-sm:contents xl:justify-end ${
              view === 'progress' ? 'sm:justify-end' : 'sm:justify-between'
            }`}
          >
            {view !== 'progress' && (
              <span className="hidden shrink-0 sm:inline-flex">
                <button type="button" onClick={goToToday} className={chipBtnSm}>
                  Today
                </button>
              </span>
            )}
            <nav
              aria-label="Views"
              className="inline-flex items-center gap-0.5 rounded-full border border-line/70 bg-surface-2 p-1 max-sm:fixed max-sm:inset-x-4 max-sm:bottom-[max(0.85rem,env(safe-area-inset-bottom))] max-sm:z-40 max-sm:grid max-sm:grid-cols-5 max-sm:gap-0.5 max-sm:rounded-[28px] max-sm:border-line max-sm:bg-surface max-sm:p-1.5 max-sm:shadow-lift"
            >
              {VIEWS.map(({ id, label, Icon }) => {
                const active = view === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setView(id)}
                    aria-pressed={active}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent max-sm:min-h-11 max-sm:flex-col max-sm:gap-0.5 max-sm:rounded-[22px] max-sm:px-1 max-sm:py-1.5 max-sm:text-[11px] ${
                      active
                        ? 'bg-ink text-canvas shadow-sm'
                        : 'text-ink-2 hover:bg-surface/70 hover:text-ink'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-[17px] w-[17px] max-sm:h-5 max-sm:w-5" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {view === 'progress' && (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <SectionTabs value={section} onChange={setSection} />
              <HistoryRangeControl value={historyRange} onChange={setHistoryRange} />
            </div>
            <Suspense fallback={<ProgressLoading />}>
              {section === 'workout' ? (
                <WorkoutProgress logs={state.logs} range={historyRange} />
              ) : (
                <BodyTrends
                  bodyWeights={state.bodyWeights}
                  bodyMeasurements={state.bodyMeasurements ?? {}}
                  profile={state.profile}
                  measurementUnit={measurementUnit}
                  bodyFatMethod={state.bodyFatMethod ?? 'navy'}
                  range={historyRange}
                  onChangeBodyFatMethod={changeBodyFatMethod}
                  onSaveBodyWeight={saveBodyWeight}
                  onSaveMeasurements={saveBodyMeasurements}
                  onChangeMeasurementUnit={changeMeasurementUnit}
                  onSaveProfile={saveProfile}
                />
              )}
            </Suspense>
          </>
        )}
        {view === 'week' && (
          <WeekCalendar
            weekStart={weekStart}
            workoutDays={workoutDays}
            plans={state.plans}
            datePlans={state.datePlans ?? {}}
            logs={state.logs}
            bodyWeights={state.bodyWeights}
            bodyMeasurements={state.bodyMeasurements ?? {}}
            profile={state.profile}
            measurementUnit={measurementUnit}
            bodyFatMethod={state.bodyFatMethod ?? 'navy'}
            onOpenDay={openDay}
          />
        )}
        {view === 'month' && (
          <MonthCalendar
            anchorDate={anchorDate}
            workoutDays={workoutDays}
            plans={state.plans}
            datePlans={state.datePlans ?? {}}
            logs={state.logs}
            bodyWeights={state.bodyWeights}
            bodyMeasurements={state.bodyMeasurements ?? {}}
            profile={state.profile}
            measurementUnit={measurementUnit}
            bodyFatMethod={state.bodyFatMethod ?? 'navy'}
            onOpenDay={openDay}
          />
        )}
        {view === 'year' && (
          <YearCalendar
            anchorDate={anchorDate}
            workoutDays={workoutDays}
            plans={state.plans}
            datePlans={state.datePlans ?? {}}
            logs={state.logs}
            bodyWeights={state.bodyWeights}
            bodyMeasurements={state.bodyMeasurements ?? {}}
            profile={state.profile}
            measurementUnit={measurementUnit}
            onOpenDay={openDay}
            onOpenMonth={(date) => {
              setAnchorDate(date)
              setView('month')
            }}
          />
        )}
        {view === 'day' &&
          (dayHasWorkout && dayHasBody ? (
            <>
              <div className="mx-auto mb-4 max-w-3xl">
                <SectionTabs
                  size="sm"
                  value={daySection}
                  onChange={setDaySection}
                  ariaLabel="Day sections"
                />
              </div>
              {daySection === 'workout' ? (
                <DayView
                  date={anchorDate}
                  isWorkoutDay={dayHasWorkout}
                  plans={dayPlans}
                  log={dayLog}
                  onOpenDay={openDay}
                />
              ) : (
                <BodyDayView
                  date={anchorDate}
                  bodyWeight={state.bodyWeights[dayIso]}
                  measurements={state.bodyMeasurements?.[dayIso]}
                  bodyWeights={state.bodyWeights}
                  bodyMeasurements={state.bodyMeasurements ?? {}}
                  profile={state.profile}
                  measurementUnit={measurementUnit}
                  bodyFatMethod={state.bodyFatMethod ?? 'navy'}
                  onSaveBodyWeight={(weight) => saveBodyWeight(dayIso, weight)}
                  onSaveMeasurements={(measurements) => saveBodyMeasurements(dayIso, measurements)}
                  onChangeMeasurementUnit={changeMeasurementUnit}
                />
              )}
            </>
          ) : dayHasBody ? (
            <div className="mx-auto max-w-3xl space-y-3.5">
              <BodyDayView
                date={anchorDate}
                bodyWeight={state.bodyWeights[dayIso]}
                measurements={state.bodyMeasurements?.[dayIso]}
                bodyWeights={state.bodyWeights}
                bodyMeasurements={state.bodyMeasurements ?? {}}
                profile={state.profile}
                measurementUnit={measurementUnit}
                bodyFatMethod={state.bodyFatMethod ?? 'navy'}
                onSaveBodyWeight={(weight) => saveBodyWeight(dayIso, weight)}
                onSaveMeasurements={(measurements) => saveBodyMeasurements(dayIso, measurements)}
                onChangeMeasurementUnit={changeMeasurementUnit}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-line/70 bg-surface px-4 py-3.5 shadow-card sm:px-5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">No workout planned for this day</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink-3">
                    Log a one-off workout without changing your weekly schedule.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openDay(anchorDate)}
                  className={secondaryBtnSm}
                >
                  <Dumbbell className="h-4 w-4" /> Log one-off workout
                </button>
              </div>
            </div>
          ) : (
            <DayView
              date={anchorDate}
              isWorkoutDay={dayHasWorkout}
              plans={dayPlans}
              log={dayLog}
              onOpenDay={openDay}
            />
          ))}
      </main>

      {modal && openIso !== null && openWeekday !== null && (
        <Suspense fallback={<DialogLoading />}>
          <DayModal
            key={`${openIso}-${modal.initialTab ?? 'auto'}`}
          date={modal.date}
          dateIso={openIso}
          initialTab={modal.initialTab}
          plans={openPlans}
          datePlans={openDatePlans}
          isScheduled={workoutDays.includes(openWeekday)}
          logs={state.logs}
          log={openLog}
          bodyWeight={state.bodyWeights[openIso]}
          measurements={state.bodyMeasurements[openIso]}
          bodyWeights={state.bodyWeights}
          bodyMeasurements={state.bodyMeasurements ?? {}}
          profile={state.profile}
          measurementUnit={state.measurementUnit ?? 'cm'}
          bodyFatMethod={state.bodyFatMethod ?? 'navy'}
          onSaveBodyWeight={(weight) => saveBodyWeight(openIso, weight)}
          onSaveMeasurements={(measurements) => saveBodyMeasurements(openIso, measurements)}
          onChangeMeasurementUnit={changeMeasurementUnit}
          onSavePlan={(type, items) => {
            setState((current) => {
              if (!current) return current
              const workoutDays = ensureWorkoutDay(current.workoutDays, openWeekday)
              const plans = {
                ...current.plans,
                [openWeekday]: setPlanForType(current.plans[openWeekday] ?? [], type, items),
              }
              return { ...current, workoutDays, plans }
            })
          }}
          onAddPlanType={(type) => {
            setState((current) => {
              if (!current) return current
              const workoutDays = ensureWorkoutDay(current.workoutDays, openWeekday)
              const plans = {
                ...current.plans,
                [openWeekday]: addPlanType(current.plans[openWeekday] ?? [], type),
              }
              return { ...current, workoutDays, plans }
            })
          }}
          onRemovePlanType={(type) => {
            setState((current) => {
              if (!current) return current
              const remaining = removePlanType(current.plans[openWeekday] ?? [], type)
              const plans = { ...current.plans }
              if (remaining.length === 0) delete plans[openWeekday]
              else plans[openWeekday] = remaining
              const workoutDays =
                remaining.length === 0
                  ? current.workoutDays.filter((day) => day !== openWeekday)
                  : current.workoutDays
              return { ...current, workoutDays, plans }
            })
          }}
          onSaveDatePlan={(type, items) => {
            setState((current) => {
              if (!current) return current
              const existing = current.datePlans?.[openIso] ?? []
              const datePlans = {
                ...(current.datePlans ?? {}),
                [openIso]: setPlanForType(existing, type, items),
              }
              return { ...current, datePlans }
            })
          }}
          onAddDatePlanType={(type) => {
            setState((current) => {
              if (!current) return current
              const existing = current.datePlans?.[openIso] ?? []
              if (existing.some((plan) => plan.type === type)) return current
              const datePlans = {
                ...(current.datePlans ?? {}),
                [openIso]: addPlanType(existing, type),
              }
              return { ...current, datePlans }
            })
          }}
          onRemoveDatePlanType={(type) => {
            setState((current) => {
              if (!current) return current
              const remaining = removePlanType(current.datePlans?.[openIso] ?? [], type)
              const datePlans = { ...(current.datePlans ?? {}) }
              if (remaining.length === 0) delete datePlans[openIso]
              else datePlans[openIso] = remaining
              return { ...current, datePlans }
            })
          }}
          onSaveLogSection={(section) => {
            const newPrs = detectNewPrs(state?.logs, section)
            setState((current) => {
              if (!current) return current
              const existing = current.logs[openIso]
              const sections = existing
                ? existing.sections.filter((entry) => entry.type !== section.type)
                : []
              const nextLog: WorkoutLog = {
                date: openIso,
                sections: sortLogSections([...sections, section]),
              }
              return { ...current, logs: { ...current.logs, [openIso]: nextLog } }
            })
            setPrToast(newPrs.length > 0 ? newPrs : null)
          }}
          onDeleteLogSection={(type) => {
            setState((current) => {
              if (!current) return current
              const existing = current.logs[openIso]
              if (!existing) return current
              const sections = existing.sections.filter((entry) => entry.type !== type)
              const logs = { ...current.logs }
              if (sections.length === 0) delete logs[openIso]
              else logs[openIso] = { ...existing, sections }
              return { ...current, logs }
            })
          }}
          onClose={() => setModal(null)}
          />
        </Suspense>
      )}

      {prToast && prToast.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="anim-rise-in fixed inset-x-4 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] mx-auto flex max-w-sm items-start gap-3 rounded-[24px] bg-surface p-3.5 pr-2.5 shadow-pop ring-1 ring-line/70 sm:left-auto sm:right-6 sm:mx-0"
        >
          <span className="brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-brand">
            <Trophy className="h-[18px] w-[18px]" strokeWidth={2.3} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold tracking-[-0.01em] text-ink">
              {prToast.length === 1
                ? 'New personal record'
                : `${prToast.length} new personal records`}
            </p>
            <ul className="mt-1 space-y-0.5">
              {prToast.map((pr) => (
                <li
                  key={`${pr.exerciseId}-${pr.kind}`}
                  className="truncate text-[12px] font-medium text-ink-2"
                >
                  {pr.kind === 'weight' && pr.weightMode
                    ? `${pr.exerciseName} · ${formatMetric(pr.value)} ${weightModeLabel(pr.weightMode)}`
                    : `${pr.exerciseName} · ${formatMetric(pr.value)} reps`}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setPrToast(null)}
            aria-label="Dismiss personal record notification"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-3 transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {importing && (
        <Suspense fallback={<DialogLoading />}>
          <ImportDataDialog
            bodyWeights={state.bodyWeights}
            bodyMeasurements={state.bodyMeasurements ?? {}}
            measurementUnit={state.measurementUnit ?? 'cm'}
            onImportWeights={importWeights}
            onImportMeasurements={importMeasurements}
            onClose={() => setImporting(false)}
          />
        </Suspense>
      )}

      {state && !editingProfile && state.workoutDays.length > 0 && profileNeedsPrompt(state.profile) && (
        <Suspense fallback={null}>
          <ProfilePrompt
            profile={state.profile}
            unit={state.measurementUnit ?? 'cm'}
            onSave={(profile) => saveProfile({ ...profile, promptDismissed: true })}
            onSkip={skipProfilePrompt}
          />
        </Suspense>
      )}

      {editingProfile && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            className="anim-fade-in fixed inset-0 bg-black/50 dark:bg-black/75"
            onClick={() => setEditingProfile(false)}
            aria-hidden="true"
          />
          <div
            className="relative z-10 flex min-h-full items-start justify-center p-4 sm:items-center sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) setEditingProfile(false)
            }}
          >
            <div
              ref={profileDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="profile-dialog-title"
              className="anim-sheet-in w-full max-w-md rounded-[28px] border border-line/70 bg-surface p-5 shadow-pop sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="profile-dialog-title" className="font-stat text-[24px] font-bold leading-tight tracking-[-0.005em] text-ink">
                    Your profile
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    Sex, age and height power the body-fat estimate in Progress. Enter them once —
                    they sync across your devices like the rest of your data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  aria-label="Close profile"
                  className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
              <div className="mt-5">
                <ProfileForm
                  profile={state.profile}
                  unit={state.measurementUnit ?? 'cm'}
                  onSave={saveProfile}
                />
              </div>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="mt-5 w-full rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-canvas shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] transition duration-200 hover:opacity-85 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {editingSchedule && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            className="anim-fade-in fixed inset-0 bg-black/50 dark:bg-black/75"
            onClick={() => setEditingSchedule(false)}
            aria-hidden="true"
          />
          <div
            className="relative z-10 flex min-h-full items-start justify-center p-4 sm:items-center sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) setEditingSchedule(false)
            }}
          >
            <div
              ref={scheduleDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Edit weekly schedule"
              className="anim-sheet-in w-full max-w-xl"
            >
              <Setup
                initialDays={workoutDays}
                initialTypes={typesForSchedule(state)}
                onComplete={(result) => {
                  setState((current) => (current ? applySchedule(current, result) : current))
                  setEditingSchedule(false)
                }}
                onCancel={() => setEditingSchedule(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
