export type SelectionType = 'single' | 'multiple'

export type FpaTopicId =
  | 'basics-status'
  | 'inquiry-powers'
  | 'secrecy'
  | 'forms-org'
  | 'agreement-fee'
  | 'chambers-fpa'
  | 'ethics-kpea'
  | 'discipline'
  | 'standards-rules'
  | 'kes-charter'

export type BranchId =
  | 'advocacy-ethics'
  | 'civil-law'
  | 'arbitrazh-process'
  | 'civil-process'
  | 'criminal-law'
  | 'criminal-process'
  | 'bankruptcy'
  | 'labor-law'
  | 'family-law'
  | 'admin-koap-kas'
  | 'tax-law'
  | 'constitutional'

export interface FpaOption {
  index: number
  text: string
}

export interface FpaQuestion {
  id: number
  topicId: FpaTopicId
  prompt: string
  selectionType: SelectionType
  options: FpaOption[]
  correctIndices: number[]
  normRef: string
  explanation: string
  lawUpdateNote?: string
}

export interface MiniQuizQuestion {
  id: string
  oralId: string
  ticketNumber: number
  questionNumber: number
  branchId: BranchId
  prompt: string
  selectionType: SelectionType
  options: FpaOption[]
  correctIndices: number[]
  normRef: string
  explanation: string
}

export interface OralAnswerSection {
  heading: string
  content: string
}

export interface OralAnswer {
  summary: string
  plan: string[]
  norms: string[]
  sections: OralAnswerSection[]
  lawyerRole: string
  examTips: string[]
}

export interface OralQuestion {
  id: string
  ticketNumber: number
  questionNumber: number
  branchId: BranchId
  title: string
  answer: OralAnswer
  miniQuiz: MiniQuizQuestion[]
}

export interface OralIndexItem {
  id: string
  ticketNumber: number
  questionNumber: number
  branchId: BranchId
  title: string
  chunk: string
}

export type OralStudyStatus = 'unread' | 'reading' | 'learned' | 'review'

export interface FpaQuestionStat {
  attempts: number
  correct: number
  wrong: number
  inMistakes: boolean
  favorite: boolean
  lastAnsweredAt: string | null
}

export interface ExamAttempt {
  id: string
  date: string
  totalQuestions: number
  score: number
  passed: boolean
  elapsedSeconds: number
  wrongQuestionIds: number[]
}

export interface OralProgressItem {
  status: OralStudyStatus
  note: string
  lastMiniQuizScore?: number
  lastMiniQuizTotal?: number
  updatedAt: string | null
}

export interface OralQuizStat {
  attempts: number
  correct: number
  wrong: number
  inMistakes: boolean
}

export interface ProgressState {
  version: 1
  fpaStats: Record<number, FpaQuestionStat>
  examHistory: ExamAttempt[]
  oralStatus: Record<string, OralProgressItem>
  oralQuizStats: Record<string, OralQuizStat>
}

export interface ActiveExamSession {
  startedAt: number
  durationSeconds: number
  questionIds: number[]
  answers: Record<number, number[]>
  currentIndex: number
}

export type FpaStudyMode = 'all' | 'topic' | 'mistakes' | 'unanswered' | 'favorites'
export type OralQuizMode = 'random' | 'branch' | 'ticket' | 'mistakes'
