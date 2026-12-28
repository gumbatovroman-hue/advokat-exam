import type {
  ExamAttempt,
  FpaQuestion,
  FpaStudyMode,
  MiniQuizQuestion,
  OralQuizMode,
  ProgressState,
} from '../types/exam'

export const KIS_AR_QUESTION_COUNT = 90
export const KIS_AR_DURATION_SECONDS = 60 * 60
export const KIS_AR_PASS_THRESHOLD = 80

export function isAnswerCorrect(selected: number[], correct: number[]): boolean {
  const selSet = new Set(selected)
  const corSet = new Set(correct)
  if (selSet.size !== corSet.size || corSet.size === 0) return false
  for (const val of corSet) {
    if (!selSet.has(val)) return false
  }
  return true
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function buildKisArExam(
  questions: readonly FpaQuestion[],
  count = KIS_AR_QUESTION_COUNT,
): FpaQuestion[] {
  const actualCount = Math.min(count, questions.length)
  return shuffleArray(questions).slice(0, actualCount)
}

export function evaluateKisArExam(
  questions: readonly FpaQuestion[],
  answers: Record<number, number[]>,
  elapsedSeconds: number,
): ExamAttempt {
  let score = 0
  const wrongQuestionIds: number[] = []

  for (const q of questions) {
    const selected = answers[q.id] ?? []
    if (isAnswerCorrect(selected, q.correctIndices)) {
      score++
    } else {
      wrongQuestionIds.push(q.id)
    }
  }

  return {
    id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
    totalQuestions: questions.length,
    score,
    passed: score >= KIS_AR_PASS_THRESHOLD,
    elapsedSeconds,
    wrongQuestionIds,
  }
}

export function filterFpaQuestions(
  questions: readonly FpaQuestion[],
  mode: FpaStudyMode,
  progress: ProgressState,
  topicId?: string,
): FpaQuestion[] {
  switch (mode) {
    case 'topic':
      return topicId ? questions.filter((q) => q.topicId === topicId) : [...questions]
    case 'mistakes':
      return questions.filter((q) => progress.fpaStats[q.id]?.inMistakes)
    case 'unanswered':
      return questions.filter((q) => !progress.fpaStats[q.id] || progress.fpaStats[q.id].attempts === 0)
    case 'favorites':
      return questions.filter((q) => progress.fpaStats[q.id]?.favorite)
    case 'all':
    default:
      return [...questions]
  }
}

export function buildOralQuiz(
  pool: readonly MiniQuizQuestion[],
  options: {
    mode: OralQuizMode
    count?: number
    branchId?: string
    ticketNumber?: number
  },
  progress: ProgressState,
): MiniQuizQuestion[] {
  let filtered: MiniQuizQuestion[]
  switch (options.mode) {
    case 'branch':
      filtered = options.branchId
        ? pool.filter((q) => q.branchId === options.branchId)
        : [...pool]
      break
    case 'ticket':
      filtered =
        typeof options.ticketNumber === 'number'
          ? pool.filter((q) => q.ticketNumber === options.ticketNumber)
          : [...pool]
      break
    case 'mistakes':
      filtered = pool.filter((q) => progress.oralQuizStats[q.id]?.inMistakes)
      break
    case 'random':
    default:
      filtered = [...pool]
      break
  }

  const shuffled = shuffleArray(filtered)
  if (options.count && options.count > 0) {
    return shuffled.slice(0, Math.min(options.count, shuffled.length))
  }
  return shuffled
}
