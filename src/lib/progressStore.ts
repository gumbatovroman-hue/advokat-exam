import type { ActiveExamSession, ProgressState } from '../types/exam'

const PROGRESS_KEY = 'advokat-exam-progress-v1'
const ACTIVE_EXAM_KEY = 'advokat-exam-active-session-v1'

export function createDefaultProgress(): ProgressState {
  return {
    version: 1,
    fpaStats: {},
    examHistory: [],
    oralStatus: {},
    oralQuizStats: {},
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isValidProgressState(data: unknown): data is ProgressState {
  if (!isPlainObject(data)) return false
  if (data.version !== 1) return false
  if (!isPlainObject(data.fpaStats)) return false
  if (!Array.isArray(data.examHistory)) return false
  if (!isPlainObject(data.oralStatus)) return false
  if (!isPlainObject(data.oralQuizStats)) return false
  return true
}

export function loadProgress(storage: Storage = localStorage): ProgressState {
  try {
    const raw = storage.getItem(PROGRESS_KEY)
    if (!raw) return createDefaultProgress()
    const parsed: unknown = JSON.parse(raw)
    if (!isValidProgressState(parsed)) return createDefaultProgress()
    return parsed
  } catch {
    return createDefaultProgress()
  }
}

export function saveProgress(state: ProgressState, storage: Storage = localStorage): void {
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(state))
  } catch {
    // Ignore quota errors in private browsing mode
  }
}

export function exportProgressJson(state: ProgressState): string {
  return JSON.stringify(state, null, 2)
}

export function importProgressJson(
  raw: string,
): { ok: true; state: ProgressState } | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'Файл не является корректным JSON.' }
  }

  if (!isValidProgressState(parsed)) {
    return {
      ok: false,
      error: 'Структура файла не соответствует формату резервной копии тренажёра (версия 1).',
    }
  }

  return { ok: true, state: parsed }
}

export function saveActiveExamSession(
  session: ActiveExamSession | null,
  storage: Storage = localStorage,
): void {
  try {
    if (session === null) {
      storage.removeItem(ACTIVE_EXAM_KEY)
    } else {
      storage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveExamSession(storage: Storage = localStorage): ActiveExamSession | null {
  try {
    const raw = storage.getItem(ACTIVE_EXAM_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (
      !isPlainObject(parsed) ||
      typeof parsed.startedAt !== 'number' ||
      typeof parsed.durationSeconds !== 'number' ||
      !Array.isArray(parsed.questionIds) ||
      !isPlainObject(parsed.answers) ||
      typeof parsed.currentIndex !== 'number'
    ) {
      return null
    }
    return parsed as unknown as ActiveExamSession
  } catch {
    return null
  }
}
