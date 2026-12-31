import type {
  ExamAttempt,
  FpaQuestionStat,
  OralProgressItem,
  OralQuizStat,
  ProgressState,
} from '../types/exam'

function parseTs(iso: string | null | undefined): number {
  if (!iso) return 0
  const t = Date.parse(iso)
  return Number.isNaN(t) ? 0 : t
}

function mergeFpaStat(a: FpaQuestionStat, b: FpaQuestionStat): FpaQuestionStat {
  const tsA = parseTs(a.lastAnsweredAt)
  const tsB = parseTs(b.lastAnsweredAt)
  const newer = tsB >= tsA ? b : a
  return {
    attempts: Math.max(a.attempts, b.attempts),
    correct: Math.max(a.correct, b.correct),
    wrong: Math.max(a.wrong, b.wrong),
    inMistakes: newer.inMistakes,
    favorite: newer.favorite,
    lastAnsweredAt: newer.lastAnsweredAt,
  }
}

function mergeOralStatus(a: OralProgressItem, b: OralProgressItem): OralProgressItem {
  const tsA = parseTs(a.updatedAt)
  const tsB = parseTs(b.updatedAt)
  return tsB >= tsA ? b : a
}

function mergeOralQuizStat(a: OralQuizStat, b: OralQuizStat): OralQuizStat {
  const inMistakes =
    a.attempts === b.attempts
      ? a.inMistakes && b.inMistakes
      : b.attempts > a.attempts
        ? b.inMistakes
        : a.inMistakes
  return {
    attempts: Math.max(a.attempts, b.attempts),
    correct: Math.max(a.correct, b.correct),
    wrong: Math.max(a.wrong, b.wrong),
    inMistakes,
  }
}

export function mergeProgress(local: ProgressState, remote: ProgressState): ProgressState {
  // 1. FPA stats
  const fpaStats: Record<number, FpaQuestionStat> = { ...local.fpaStats }
  for (const [key, rStat] of Object.entries(remote.fpaStats)) {
    const id = Number(key)
    const lStat = fpaStats[id]
    fpaStats[id] = lStat ? mergeFpaStat(lStat, rStat) : rStat
  }

  // 2. Exam history (dedupe by id, newest first, max 50)
  const examMap = new Map<string, ExamAttempt>()
  for (const item of [...local.examHistory, ...remote.examHistory]) {
    if (!examMap.has(item.id)) {
      examMap.set(item.id, item)
    }
  }
  const examHistory = Array.from(examMap.values())
    .sort((x, y) => parseTs(y.date) - parseTs(x.date))
    .slice(0, 50)

  // 3. Oral status
  const oralStatus: Record<string, OralProgressItem> = { ...local.oralStatus }
  for (const [oralId, rItem] of Object.entries(remote.oralStatus)) {
    const lItem = oralStatus[oralId]
    oralStatus[oralId] = lItem ? mergeOralStatus(lItem, rItem) : rItem
  }

  // 4. Oral quiz stats
  const oralQuizStats: Record<string, OralQuizStat> = { ...local.oralQuizStats }
  for (const [qId, rStat] of Object.entries(remote.oralQuizStats)) {
    const lStat = oralQuizStats[qId]
    oralQuizStats[qId] = lStat ? mergeOralQuizStat(lStat, rStat) : rStat
  }

  return {
    version: 1,
    fpaStats,
    examHistory,
    oralStatus,
    oralQuizStats,
  }
}
