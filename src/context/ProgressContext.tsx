import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { ExamAttempt, OralStudyStatus, ProgressState } from '../types/exam'
import {
  createDefaultProgress,
  exportProgressJson,
  importProgressJson,
  loadProgress,
  saveProgress,
} from '../lib/progressStore'
import {
  loadGistConfig,
  saveGistConfig,
  syncWithGist,
  type GistSyncConfig,
} from '../lib/gistSync'

type Theme = 'light' | 'dark'
export type SyncStatus = 'disconnected' | 'idle' | 'syncing' | 'synced' | 'error'

export interface SyncState {
  connected: boolean
  status: SyncStatus
  lastSyncedAt: string | null
  error: string | null
  gistId: string | null
}

const THEME_KEY = 'advokat-exam-theme'

interface ProgressContextValue {
  progress: ProgressState
  theme: Theme
  syncState: SyncState
  toggleTheme: () => void
  recordFpaAnswer: (questionId: number, correct: boolean) => void
  toggleFpaFavorite: (questionId: number) => void
  recordExamAttempt: (attempt: ExamAttempt) => void
  setOralStatus: (oralId: string, status: OralStudyStatus) => void
  setOralNote: (oralId: string, note: string) => void
  recordMiniQuizScore: (oralId: string, score: number, total: number) => void
  recordOralQuizAnswer: (miniQuizId: string, correct: boolean) => void
  exportJson: () => string
  importJson: (raw: string) => { ok: true } | { ok: false; error: string }
  resetProgress: () => void
  connectGistToken: (token: string) => Promise<{ ok: true } | { ok: false; error: string }>
  disconnectGist: () => void
  syncNow: () => Promise<{ ok: true } | { ok: false; error: string }>
}

const ProgressContext = createContext<ProgressContextValue | null>(null)

function loadInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // ignore
  }
  return 'light'
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [theme, setTheme] = useState<Theme>(() => loadInitialTheme())
  const [gistConfig, setGistConfig] = useState<GistSyncConfig | null>(() => loadGistConfig())
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadGistConfig() ? 'idle' : 'disconnected',
  )
  const [syncError, setSyncError] = useState<string | null>(null)

  const progressRef = useRef(progress)
  progressRef.current = progress
  const configRef = useRef(gistConfig)
  configRef.current = gistConfig
  const isSyncingRef = useRef(false)
  const skipNextAutoSyncRef = useRef(true)
  const lastSyncEpochRef = useRef(0)

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // ignore
    }
  }, [theme])

  const runSync = useCallback(
    async (explicitConfig?: GistSyncConfig): Promise<{ ok: true } | { ok: false; error: string }> => {
      const cfg = explicitConfig ?? configRef.current
      if (!cfg) return { ok: false, error: 'Синхронизация не подключена.' }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncStatus('idle')
        return { ok: false, error: 'Нет подключения к интернету.' }
      }
      if (isSyncingRef.current) return { ok: true }

      isSyncingRef.current = true
      setSyncStatus('syncing')
      setSyncError(null)

      try {
        const res = await syncWithGist(progressRef.current, cfg)
        if (!res.ok) {
          setSyncStatus('error')
          setSyncError(res.error)
          return { ok: false, error: res.error }
        }

        const updatedCfg: GistSyncConfig = {
          token: cfg.token,
          gistId: res.gistId,
          lastSyncedAt: res.syncedAt,
        }
        saveGistConfig(updatedCfg)
        setGistConfig(updatedCfg)
        lastSyncEpochRef.current = Date.now()

        // Avoid re-triggering debounced sync from the merged update
        skipNextAutoSyncRef.current = true
        setProgress(res.merged)
        setSyncStatus('synced')
        return { ok: true }
      } finally {
        isSyncingRef.current = false
      }
    },
    [],
  )

  // Initial sync on app mount if connected
  useEffect(() => {
    if (configRef.current) {
      void runSync(configRef.current)
    }
  }, [runSync])

  // Debounced auto-sync on local progress changes (3s)
  useEffect(() => {
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false
      return
    }
    if (!configRef.current) return
    const timer = window.setTimeout(() => {
      void runSync()
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [progress, runSync])

  // Sync on coming back online or returning to tab after >30s
  useEffect(() => {
    const handleOnline = () => {
      if (configRef.current) void runSync()
    }
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        configRef.current &&
        Date.now() - lastSyncEpochRef.current > 30_000
      ) {
        void runSync()
      }
    }
    window.addEventListener('online', handleOnline)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('online', handleOnline)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [runSync])

  const connectGistToken = useCallback(
    async (rawToken: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      const token = rawToken.trim()
      if (!token) return { ok: false, error: 'Вставьте токен GitHub.' }
      const newCfg: GistSyncConfig = { token, gistId: null, lastSyncedAt: null }
      const res = await runSync(newCfg)
      return res
    },
    [runSync],
  )

  const disconnectGist = useCallback(() => {
    saveGistConfig(null)
    setGistConfig(null)
    setSyncStatus('disconnected')
    setSyncError(null)
  }, [])

  const syncNow = useCallback(() => runSync(), [runSync])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const recordFpaAnswer = useCallback((questionId: number, correct: boolean) => {
    setProgress((prev) => {
      const existing = prev.fpaStats[questionId] ?? {
        attempts: 0,
        correct: 0,
        wrong: 0,
        inMistakes: false,
        favorite: false,
        lastAnsweredAt: null,
      }
      return {
        ...prev,
        fpaStats: {
          ...prev.fpaStats,
          [questionId]: {
            ...existing,
            attempts: existing.attempts + 1,
            correct: existing.correct + (correct ? 1 : 0),
            wrong: existing.wrong + (correct ? 0 : 1),
            inMistakes: !correct,
            lastAnsweredAt: new Date().toISOString(),
          },
        },
      }
    })
  }, [])

  const toggleFpaFavorite = useCallback((questionId: number) => {
    setProgress((prev) => {
      const existing = prev.fpaStats[questionId] ?? {
        attempts: 0,
        correct: 0,
        wrong: 0,
        inMistakes: false,
        favorite: false,
        lastAnsweredAt: null,
      }
      return {
        ...prev,
        fpaStats: {
          ...prev.fpaStats,
          [questionId]: {
            ...existing,
            favorite: !existing.favorite,
            lastAnsweredAt: new Date().toISOString(),
          },
        },
      }
    })
  }, [])

  const recordExamAttempt = useCallback((attempt: ExamAttempt) => {
    const now = new Date().toISOString()
    setProgress((prev) => {
      const updatedStats = { ...prev.fpaStats }
      for (const qid of attempt.wrongQuestionIds) {
        const existing = updatedStats[qid] ?? {
          attempts: 0,
          correct: 0,
          wrong: 0,
          inMistakes: false,
          favorite: false,
          lastAnsweredAt: null,
        }
        updatedStats[qid] = {
          ...existing,
          inMistakes: true,
          lastAnsweredAt: now,
        }
      }
      return {
        ...prev,
        fpaStats: updatedStats,
        examHistory: [attempt, ...prev.examHistory].slice(0, 50),
      }
    })
  }, [])

  const setOralStatus = useCallback((oralId: string, status: OralStudyStatus) => {
    setProgress((prev) => {
      const existing = prev.oralStatus[oralId] ?? {
        status: 'unread' as const,
        note: '',
        updatedAt: null,
      }
      return {
        ...prev,
        oralStatus: {
          ...prev.oralStatus,
          [oralId]: {
            ...existing,
            status,
            updatedAt: new Date().toISOString(),
          },
        },
      }
    })
  }, [])

  const setOralNote = useCallback((oralId: string, note: string) => {
    setProgress((prev) => {
      const existing = prev.oralStatus[oralId] ?? {
        status: 'reading' as const,
        note: '',
        updatedAt: null,
      }
      return {
        ...prev,
        oralStatus: {
          ...prev.oralStatus,
          [oralId]: {
            ...existing,
            note,
            updatedAt: new Date().toISOString(),
          },
        },
      }
    })
  }, [])

  const recordMiniQuizScore = useCallback((oralId: string, score: number, total: number) => {
    setProgress((prev) => {
      const existing = prev.oralStatus[oralId] ?? {
        status: 'reading' as const,
        note: '',
        updatedAt: null,
      }
      return {
        ...prev,
        oralStatus: {
          ...prev.oralStatus,
          [oralId]: {
            ...existing,
            lastMiniQuizScore: score,
            lastMiniQuizTotal: total,
            updatedAt: new Date().toISOString(),
          },
        },
      }
    })
  }, [])

  const recordOralQuizAnswer = useCallback((miniQuizId: string, correct: boolean) => {
    setProgress((prev) => {
      const existing = prev.oralQuizStats[miniQuizId] ?? {
        attempts: 0,
        correct: 0,
        wrong: 0,
        inMistakes: false,
      }
      return {
        ...prev,
        oralQuizStats: {
          ...prev.oralQuizStats,
          [miniQuizId]: {
            attempts: existing.attempts + 1,
            correct: existing.correct + (correct ? 1 : 0),
            wrong: existing.wrong + (correct ? 0 : 1),
            inMistakes: !correct,
          },
        },
      }
    })
  }, [])

  const exportJson = useCallback(() => exportProgressJson(progress), [progress])

  const importJson = useCallback((raw: string): { ok: true } | { ok: false; error: string } => {
    const res = importProgressJson(raw)
    if (!res.ok) return res
    setProgress(res.state)
    return { ok: true }
  }, [])

  const resetProgress = useCallback(() => {
    setProgress(createDefaultProgress())
  }, [])

  const syncState: SyncState = {
    connected: Boolean(gistConfig),
    status: syncStatus,
    lastSyncedAt: gistConfig?.lastSyncedAt ?? null,
    error: syncError,
    gistId: gistConfig?.gistId ?? null,
  }

  return (
    <ProgressContext.Provider
      value={{
        progress,
        theme,
        syncState,
        toggleTheme,
        recordFpaAnswer,
        toggleFpaFavorite,
        recordExamAttempt,
        setOralStatus,
        setOralNote,
        recordMiniQuizScore,
        recordOralQuizAnswer,
        exportJson,
        importJson,
        resetProgress,
        connectGistToken,
        disconnectGist,
        syncNow,
      }}
    >
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used within ProgressProvider')
  return ctx
}
