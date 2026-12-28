import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ExamAttempt, OralStudyStatus, ProgressState } from '../types/exam'
import {
  createDefaultProgress,
  exportProgressJson,
  importProgressJson,
  loadProgress,
  saveProgress,
} from '../lib/progressStore'

type Theme = 'light' | 'dark'
const THEME_KEY = 'advokat-exam-theme'

interface ProgressContextValue {
  progress: ProgressState
  theme: Theme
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
          },
        },
      }
    })
  }, [])

  const recordExamAttempt = useCallback((attempt: ExamAttempt) => {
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

  return (
    <ProgressContext.Provider
      value={{
        progress,
        theme,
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
