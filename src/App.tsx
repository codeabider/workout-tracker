import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Dumbbell, LoaderCircle, Settings2 } from 'lucide-react'
import { AccountMenu } from './components/AccountMenu'
import { Brand } from './components/Brand'
import { DayModal } from './components/DayModal'
import { DayView } from './components/DayView'
import { Login } from './components/Login'
import { MonthCalendar } from './components/MonthCalendar'
import { ProgressView } from './components/ProgressView'
import { Setup, type SetupResult } from './components/Setup'
import { SyncScreen } from './components/SyncScreen'
import { ThemeToggle } from './components/ThemeToggle'
import { WeekCalendar } from './components/WeekCalendar'
import { useAuthSession } from './hooks/useAuthSession'
import { useCloudSync } from './hooks/useCloudSync'
import {
  MON_FIRST,
  addDays,
  formatDateLong,
  formatMonthYear,
  formatWeekRange,
  startOfWeek,
  toISO,
} from './lib/date'
import {
  addPlanType,
  dailyRecoveryWalkItems,
  removePlanType,
  setPlanForType,
  sortLogSections,
  sortPlans,
} from './lib/plans'
import { clearState, loadState, saveState } from './lib/storage'
import { supabase } from './lib/supabase'
import { applyTheme, getInitialTheme, type Theme } from './lib/theme'
import { iconBtn, secondaryBtnSm } from './lib/ui'
import type {
  AppState,
  CalendarView,
  DayPlan,
  DayTab,
  DayType,
  PlanItem,
  WorkoutLog,
} from './types'

interface ModalRequest {
  date: Date
  initialTab?: DayTab
}

const CALENDAR_VIEWS: CalendarView[] = ['day', 'week', 'month', 'progress']

const EMPTY_STATE: AppState = { workoutDays: [], plans: {}, logs: {}, bodyWeights: {} }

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
    logs: previous?.logs ?? {},
    bodyWeights: previous?.bodyWeights ?? {},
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
  const { configured, session, loading: authLoading } = useAuthSession()
  const [state, setState] = useState<AppState | null>(() => loadState())
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme())
  const [view, setView] = useState<CalendarView>('week')
  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  })
  const [modal, setModal] = useState<ModalRequest | null>(null)
  const [editingSchedule, setEditingSchedule] = useState(false)

  const userId = session?.user.id ?? null
  const {
    phase: syncPhase,
    status: syncStatus,
    retry: retrySync,
  } = useCloudSync({ enabled: configured, userId, state, setState })

  useEffect(() => {
    if (state) saveState(state)
  }, [state])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const weekStart = useMemo(() => startOfWeek(anchorDate), [anchorDate])

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  async function handleSignOut() {
    try {
      await supabase?.auth.signOut({ scope: 'local' })
    } catch {
      // Clear local data even if the sign-out request fails.
    }
    clearState()
    setState(null)
    setModal(null)
    setEditingSchedule(false)
  }

  function handleDeleteAllData() {
    setState(EMPTY_STATE)
    setModal(null)
    setEditingSchedule(false)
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

  if (configured && authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoaderCircle
          className="h-6 w-6 animate-spin text-indigo-500 dark:text-indigo-400"
          aria-label="Loading"
        />
      </div>
    )
  }

  if (configured && !session) {
    return <Login theme={theme} onToggleTheme={toggleTheme} />
  }

  if (configured && session && syncPhase !== 'ready') {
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
      <div className="relative min-h-screen bg-gradient-to-b from-indigo-50 via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
        <div className="absolute right-4 top-4 flex items-center gap-2 sm:right-6 sm:top-6">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          {configured && session && (
            <AccountMenu
              email={session.user.email ?? 'Account'}
              status={syncStatus}
              onSignOut={() => void handleSignOut()}
              onDeleteAllData={handleDeleteAllData}
            />
          )}
        </div>
        <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
          <Brand />
          <Setup onComplete={(result) => setState((current) => createInitialState(result, current))} />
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
        : view === 'progress'
          ? 'Progress'
          : formatDateLong(anchorDate)

  function shiftPeriod(direction: -1 | 1) {
    if (view === 'day') {
      setAnchorDate((current) => addDays(current, direction))
    } else if (view === 'week') {
      setAnchorDate((current) => addDays(current, direction * 7))
    } else {
      setAnchorDate(
        (current) => new Date(current.getFullYear(), current.getMonth() + direction, 1),
      )
    }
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 dark:bg-indigo-500 dark:shadow-indigo-500/30">
              <Dumbbell className="h-5 w-5" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
                Workout Tracker
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                {workoutDays.length} day{workoutDays.length === 1 ? '' : 's'} a week
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button
              type="button"
              onClick={() => setEditingSchedule(true)}
              className={secondaryBtnSm}
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Edit schedule</span>
              <span className="sm:hidden">Schedule</span>
            </button>
            {configured && session && (
              <AccountMenu
                email={session.user.email ?? 'Account'}
                status={syncStatus}
                onSignOut={() => void handleSignOut()}
                onDeleteAllData={handleDeleteAllData}
              />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:py-7">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {view === 'progress' ? (
            <div className="flex min-w-0 items-baseline gap-3">
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Progress
              </h1>
              <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
                Body weight, strength, and weekly activity
              </p>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous"
                className={iconBtn}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h1 className="min-w-0 flex-1 truncate px-1 text-center text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:min-w-[260px] sm:text-2xl">
                {periodLabel}
              </h1>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next"
                className={iconBtn}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            {view !== 'progress' && (
              <button type="button" onClick={goToToday} className={secondaryBtnSm}>
                Today
              </button>
            )}
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
              {CALENDAR_VIEWS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setView(option)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize transition ${
                    view === option
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {view === 'week' && (
          <WeekCalendar
            weekStart={weekStart}
            workoutDays={workoutDays}
            plans={state.plans}
            logs={state.logs}
            onOpenDay={openDay}
          />
        )}
        {view === 'month' && (
          <MonthCalendar
            anchorDate={anchorDate}
            workoutDays={workoutDays}
            plans={state.plans}
            logs={state.logs}
            onOpenDay={openDay}
          />
        )}
        {view === 'day' && (
          <DayView
            date={anchorDate}
            isWorkoutDay={workoutDays.includes(anchorDate.getDay())}
            plans={state.plans[anchorDate.getDay()]}
            log={state.logs[toISO(anchorDate)]}
            bodyWeight={state.bodyWeights[toISO(anchorDate)]}
            onSaveBodyWeight={(weight) => saveBodyWeight(toISO(anchorDate), weight)}
            onOpenDay={openDay}
          />
        )}
        {view === 'progress' && (
          <ProgressView
            bodyWeights={state.bodyWeights}
            logs={state.logs}
            onSaveBodyWeight={saveBodyWeight}
          />
        )}
      </main>

      {modal && openIso !== null && openWeekday !== null && (
        <DayModal
          key={`${openIso}-${modal.initialTab ?? 'auto'}`}
          date={modal.date}
          initialTab={modal.initialTab}
          plans={openPlans}
          log={openLog}
          bodyWeight={openIso !== null ? state.bodyWeights[openIso] : undefined}
          onSaveBodyWeight={(weight) => {
            if (openIso !== null) saveBodyWeight(openIso, weight)
          }}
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
          onSaveLogSection={(section) => {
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
      )}

      {editingSchedule && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm dark:bg-black/70"
            onClick={() => setEditingSchedule(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 my-6 w-full max-w-xl">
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
      )}
    </div>
  )
}
