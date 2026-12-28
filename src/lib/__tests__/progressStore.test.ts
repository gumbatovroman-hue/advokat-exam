import { describe, it, expect, beforeEach } from 'vitest'
import {
  createDefaultProgress,
  loadProgress,
  saveProgress,
  exportProgressJson,
  importProgressJson,
  saveActiveExamSession,
  loadActiveExamSession,
} from '../progressStore'

describe('progressStore', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns default progress when storage is empty or corrupted', () => {
    expect(loadProgress()).toEqual(createDefaultProgress())

    localStorage.setItem('advokat-exam-progress-v1', '{broken json')
    expect(loadProgress()).toEqual(createDefaultProgress())
  })

  it('round-trips progress via localStorage and JSON export/import', () => {
    const state = createDefaultProgress()
    state.fpaStats[10] = {
      attempts: 2,
      correct: 1,
      wrong: 1,
      inMistakes: true,
      favorite: true,
      lastAnsweredAt: '2026-12-29T00:00:00Z',
    }
    saveProgress(state)
    expect(loadProgress()).toEqual(state)

    const exported = exportProgressJson(state)
    const imported = importProgressJson(exported)
    expect(imported.ok).toBe(true)
    if (imported.ok) {
      expect(imported.state).toEqual(state)
    }
  })

  it('rejects malformed or wrong-schema JSON without throwing', () => {
    expect(importProgressJson('not-json').ok).toBe(false)
    expect(importProgressJson(JSON.stringify({ version: 99 })).ok).toBe(false)
    expect(importProgressJson(JSON.stringify({ version: 1, fpaStats: 'bad' })).ok).toBe(false)
  })

  it('persists and clears active exam session', () => {
    const session = {
      startedAt: Date.now(),
      durationSeconds: 3600,
      questionIds: [1, 2, 3],
      answers: { 1: [2] },
      currentIndex: 1,
    }
    saveActiveExamSession(session)
    expect(loadActiveExamSession()).toEqual(session)

    saveActiveExamSession(null)
    expect(loadActiveExamSession()).toBeNull()
  })
})
