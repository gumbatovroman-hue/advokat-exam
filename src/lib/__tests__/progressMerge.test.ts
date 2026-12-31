import { describe, it, expect } from 'vitest'
import { mergeProgress } from '../progressMerge'
import { createDefaultProgress } from '../progressStore'

describe('mergeProgress', () => {
  it('merges FPA mistakes using the newer timestamp so fixed mistakes stay fixed', () => {
    const local = createDefaultProgress()
    local.fpaStats[10] = {
      attempts: 1,
      correct: 0,
      wrong: 1,
      inMistakes: true,
      favorite: false,
      lastAnsweredAt: '2026-12-30T10:00:00.000Z',
    }

    const remote = createDefaultProgress()
    remote.fpaStats[10] = {
      attempts: 2,
      correct: 1,
      wrong: 1,
      inMistakes: false,
      favorite: true,
      lastAnsweredAt: '2026-12-30T12:00:00.000Z',
    }

    const merged = mergeProgress(local, remote)
    expect(merged.fpaStats[10].inMistakes).toBe(false)
    expect(merged.fpaStats[10].favorite).toBe(true)
    expect(merged.fpaStats[10].attempts).toBe(2)
    expect(merged.fpaStats[10].correct).toBe(1)
  })

  it('keeps mistakes made on phone when computer has never answered that question', () => {
    const computer = createDefaultProgress()
    const phone = createDefaultProgress()
    phone.fpaStats[42] = {
      attempts: 1,
      correct: 0,
      wrong: 1,
      inMistakes: true,
      favorite: false,
      lastAnsweredAt: '2026-12-31T08:00:00.000Z',
    }

    const merged = mergeProgress(computer, phone)
    expect(merged.fpaStats[42]?.inMistakes).toBe(true)
  })

  it('deduplicates examHistory by id and sorts newest first', () => {
    const a = createDefaultProgress()
    a.examHistory = [
      {
        id: 'e1',
        date: '2026-12-29T10:00:00.000Z',
        totalQuestions: 90,
        score: 75,
        passed: false,
        elapsedSeconds: 2000,
        wrongQuestionIds: [1, 2],
      },
    ]
    const b = createDefaultProgress()
    b.examHistory = [
      a.examHistory[0],
      {
        id: 'e2',
        date: '2026-12-30T15:00:00.000Z',
        totalQuestions: 90,
        score: 85,
        passed: true,
        elapsedSeconds: 1800,
        wrongQuestionIds: [3],
      },
    ]

    const merged = mergeProgress(a, b)
    expect(merged.examHistory.map((e) => e.id)).toEqual(['e2', 'e1'])
  })

  it('picks newer oralStatus entry by updatedAt', () => {
    const a = createDefaultProgress()
    a.oralStatus['b01-q1'] = {
      status: 'reading',
      note: 'старая заметка',
      updatedAt: '2026-12-29T10:00:00.000Z',
    }
    const b = createDefaultProgress()
    b.oralStatus['b01-q1'] = {
      status: 'learned',
      note: 'новая заметка',
      lastMiniQuizScore: 3,
      lastMiniQuizTotal: 3,
      updatedAt: '2026-12-30T10:00:00.000Z',
    }

    const merged = mergeProgress(a, b)
    expect(merged.oralStatus['b01-q1'].status).toBe('learned')
    expect(merged.oralStatus['b01-q1'].note).toBe('новая заметка')
  })
})
