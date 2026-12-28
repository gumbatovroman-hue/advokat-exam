import { describe, it, expect } from 'vitest'
import {
  isAnswerCorrect,
  buildKisArExam,
  evaluateKisArExam,
  filterFpaQuestions,
  buildOralQuiz,
} from '../examEngine'
import { createDefaultProgress } from '../progressStore'
import type { FpaQuestion, MiniQuizQuestion } from '../../types/exam'

function makeFpaQuestion(id: number, overrides: Partial<FpaQuestion> = {}): FpaQuestion {
  return {
    id,
    topicId: id % 2 === 0 ? 'ethics-kpea' : 'basics-status',
    prompt: `Вопрос № ${id}`,
    selectionType: 'single',
    options: [
      { index: 1, text: 'Вариант 1' },
      { index: 2, text: 'Вариант 2' },
      { index: 3, text: 'Вариант 3' },
      { index: 4, text: 'Вариант 4' },
    ],
    correctIndices: [2],
    normRef: 'ст. 1 63-ФЗ',
    explanation: 'Пояснение',
    ...overrides,
  }
}

function makeMiniQuestion(idx: number, overrides: Partial<MiniQuizQuestion> = {}): MiniQuizQuestion {
  return {
    id: `b01-q1-m${idx}`,
    oralId: 'b01-q1',
    ticketNumber: 1,
    questionNumber: 1,
    branchId: 'civil-law',
    prompt: `Мини-вопрос ${idx}`,
    selectionType: 'single',
    options: [
      { index: 1, text: 'A' },
      { index: 2, text: 'B' },
      { index: 3, text: 'C' },
      { index: 4, text: 'D' },
    ],
    correctIndices: [1],
    normRef: 'ст. 307 ГК РФ',
    explanation: 'Пояснение',
    ...overrides,
  }
}

describe('isAnswerCorrect', () => {
  it('checks single choice accurately', () => {
    expect(isAnswerCorrect([2], [2])).toBe(true)
    expect(isAnswerCorrect([1], [2])).toBe(false)
    expect(isAnswerCorrect([], [2])).toBe(false)
  })

  it('treats multiple choice as order-independent exact set equality', () => {
    expect(isAnswerCorrect([3, 1], [1, 3])).toBe(true)
    expect(isAnswerCorrect([1, 3, 1], [1, 3])).toBe(true)
    expect(isAnswerCorrect([1], [1, 3])).toBe(false)
    expect(isAnswerCorrect([1, 2, 3], [1, 3])).toBe(false)
    expect(isAnswerCorrect([], [1, 3])).toBe(false)
  })
})

describe('buildKisArExam', () => {
  it('selects 90 unique questions from a 355-question pool', () => {
    const pool = Array.from({ length: 355 }, (_, i) => makeFpaQuestion(i + 1))
    const exam = buildKisArExam(pool)
    expect(exam).toHaveLength(90)
    expect(new Set(exam.map((q) => q.id)).size).toBe(90)
  })
})

describe('evaluateKisArExam', () => {
  it('fails at 79/90 and passes at 80/90', () => {
    const questions = Array.from({ length: 90 }, (_, i) => makeFpaQuestion(i + 1))

    const answers79: Record<number, number[]> = {}
    questions.forEach((q, idx) => {
      answers79[q.id] = idx < 79 ? [2] : [1]
    })
    const res79 = evaluateKisArExam(questions, answers79, 1200)
    expect(res79.score).toBe(79)
    expect(res79.passed).toBe(false)
    expect(res79.wrongQuestionIds).toHaveLength(11)

    const answers80: Record<number, number[]> = {}
    questions.forEach((q, idx) => {
      answers80[q.id] = idx < 80 ? [2] : [1]
    })
    const res80 = evaluateKisArExam(questions, answers80, 1500)
    expect(res80.score).toBe(80)
    expect(res80.passed).toBe(true)
    expect(res80.wrongQuestionIds).toHaveLength(10)
  })
})

describe('filterFpaQuestions', () => {
  it('filters by topic, mistakes, unanswered, and favorites', () => {
    const pool = [makeFpaQuestion(1), makeFpaQuestion(2), makeFpaQuestion(3), makeFpaQuestion(4)]
    const progress = createDefaultProgress()
    progress.fpaStats[1] = {
      attempts: 1,
      correct: 0,
      wrong: 1,
      inMistakes: true,
      favorite: false,
      lastAnsweredAt: '2026-12-29T00:00:00Z',
    }
    progress.fpaStats[2] = {
      attempts: 1,
      correct: 1,
      wrong: 0,
      inMistakes: false,
      favorite: true,
      lastAnsweredAt: '2026-12-29T00:00:00Z',
    }

    expect(filterFpaQuestions(pool, 'topic', progress, 'ethics-kpea').map((q) => q.id)).toEqual([2, 4])
    expect(filterFpaQuestions(pool, 'mistakes', progress).map((q) => q.id)).toEqual([1])
    expect(filterFpaQuestions(pool, 'unanswered', progress).map((q) => q.id)).toEqual([3, 4])
    expect(filterFpaQuestions(pool, 'favorites', progress).map((q) => q.id)).toEqual([2])
  })
})

describe('buildOralQuiz', () => {
  it('builds quiz by branch, ticket, mistakes, and random count', () => {
    const pool = [
      makeMiniQuestion(1, { id: 'q1', branchId: 'civil-law', ticketNumber: 1 }),
      makeMiniQuestion(2, { id: 'q2', branchId: 'criminal-law', ticketNumber: 2 }),
      makeMiniQuestion(3, { id: 'q3', branchId: 'civil-law', ticketNumber: 2 }),
    ]
    const progress = createDefaultProgress()
    progress.oralQuizStats['q2'] = { attempts: 1, correct: 0, wrong: 1, inMistakes: true }

    expect(buildOralQuiz(pool, { mode: 'branch', branchId: 'civil-law' }, progress)).toHaveLength(2)
    expect(buildOralQuiz(pool, { mode: 'ticket', ticketNumber: 2 }, progress)).toHaveLength(2)
    expect(buildOralQuiz(pool, { mode: 'mistakes' }, progress).map((q) => q.id)).toEqual(['q2'])
    expect(buildOralQuiz(pool, { mode: 'random', count: 2 }, progress)).toHaveLength(2)
  })
})
