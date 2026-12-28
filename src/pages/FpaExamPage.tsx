import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { QuestionCard } from '../components/QuestionCard'
import { useProgress } from '../context/ProgressContext'
import { FPA_TOPIC_MAP } from '../data/taxonomy'
import { useQuizKeyboard } from '../hooks/useQuizKeyboard'
import { loadFpaQuestions } from '../lib/dataLoader'
import {
  buildKisArExam,
  evaluateKisArExam,
  KIS_AR_DURATION_SECONDS,
  KIS_AR_PASS_THRESHOLD,
  KIS_AR_QUESTION_COUNT,
} from '../lib/examEngine'
import { loadActiveExamSession, saveActiveExamSession } from '../lib/progressStore'
import type { ActiveExamSession, ExamAttempt, FpaQuestion } from '../types/exam'

function formatTimer(sec: number): string {
  const clamped = Math.max(0, sec)
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

export function FpaExamPage() {
  const { recordExamAttempt } = useProgress()
  const [allQuestions, setAllQuestions] = useState<FpaQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<ActiveExamSession | null>(null)
  const [remainingSec, setRemainingSec] = useState(KIS_AR_DURATION_SECONDS)
  const [result, setResult] = useState<ExamAttempt | null>(null)
  const [finishedQuestions, setFinishedQuestions] = useState<FpaQuestion[]>([])
  const [finishedAnswers, setFinishedAnswers] = useState<Record<number, number[]>>({})
  const autoFinishedRef = useRef(false)

  useEffect(() => {
    loadFpaQuestions()
      .then((list) => {
        setAllQuestions(list)
        const saved = loadActiveExamSession()
        if (saved) {
          setSession(saved)
          const elapsed = Math.floor((Date.now() - saved.startedAt) / 1000)
          setRemainingSec(Math.max(0, saved.durationSeconds - elapsed))
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const questionMap = useMemo(
    () => new Map(allQuestions.map((q) => [q.id, q])),
    [allQuestions],
  )

  const examQuestions = useMemo(() => {
    if (!session) return []
    return session.questionIds
      .map((id) => questionMap.get(id))
      .filter((q): q is FpaQuestion => Boolean(q))
  }, [session, questionMap])

  const finishExam = useCallback(
    (currentSession: ActiveExamSession) => {
      const qs = currentSession.questionIds
        .map((id) => questionMap.get(id))
        .filter((q): q is FpaQuestion => Boolean(q))
      const elapsed = Math.min(
        currentSession.durationSeconds,
        Math.max(1, Math.floor((Date.now() - currentSession.startedAt) / 1000)),
      )
      const attempt = evaluateKisArExam(qs, currentSession.answers, elapsed)
      recordExamAttempt(attempt)
      saveActiveExamSession(null)
      setFinishedQuestions(qs)
      setFinishedAnswers(currentSession.answers)
      setResult(attempt)
      setSession(null)
    },
    [questionMap, recordExamAttempt],
  )

  useEffect(() => {
    if (!session || result) return
    saveActiveExamSession(session)
  }, [session, result])

  useEffect(() => {
    if (!session || result) return
    autoFinishedRef.current = false
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - session.startedAt) / 1000)
      const left = Math.max(0, session.durationSeconds - elapsed)
      setRemainingSec(left)
      if (left <= 0 && !autoFinishedRef.current) {
        autoFinishedRef.current = true
        finishExam(session)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [session, result, finishExam])

  const startNewExam = () => {
    const picked = buildKisArExam(allQuestions, KIS_AR_QUESTION_COUNT)
    const nextSession: ActiveExamSession = {
      startedAt: Date.now(),
      durationSeconds: KIS_AR_DURATION_SECONDS,
      questionIds: picked.map((q) => q.id),
      answers: {},
      currentIndex: 0,
    }
    setResult(null)
    setSession(nextSession)
    setRemainingSec(KIS_AR_DURATION_SECONDS)
    saveActiveExamSession(nextSession)
  }

  const currentQuestion = session ? examQuestions[session.currentIndex] : undefined
  const currentSelected =
    session && currentQuestion ? (session.answers[currentQuestion.id] ?? []) : []

  const handleToggleOption = useCallback(
    (idx: number) => {
      if (!session || !currentQuestion) return
      setSession((prev) => {
        if (!prev) return prev
        const existing = prev.answers[currentQuestion.id] ?? []
        const nextSel =
          currentQuestion.selectionType === 'single'
            ? [idx]
            : existing.includes(idx)
              ? existing.filter((x) => x !== idx)
              : [...existing, idx].sort((a, b) => a - b)
        return {
          ...prev,
          answers: { ...prev.answers, [currentQuestion.id]: nextSel },
        }
      })
    },
    [session, currentQuestion],
  )

  const goPrev = useCallback(() => {
    setSession((prev) =>
      prev ? { ...prev, currentIndex: Math.max(0, prev.currentIndex - 1) } : prev,
    )
  }, [])

  const goNext = useCallback(() => {
    setSession((prev) =>
      prev
        ? { ...prev, currentIndex: Math.min(prev.questionIds.length - 1, prev.currentIndex + 1) }
        : prev,
    )
  }, [])

  useQuizKeyboard({
    enabled: Boolean(session && currentQuestion && !result),
    optionCount: currentQuestion?.options.length ?? 0,
    onSelectOption: handleToggleOption,
    onSubmitOrNext: goNext,
    onPrev: goPrev,
    onNext: goNext,
  })

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Загрузка базы ФПА...</div>
  }

  // Result Protocol Screen
  if (result) {
    const wrongSet = new Set(result.wrongQuestionIds)
    const wrongQuestions = finishedQuestions.filter((q) => wrongSet.has(q.id))

    return (
      <div className="space-y-6">
        <div
          className={`rounded-2xl border p-6 ${
            result.passed
              ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
              : 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {result.passed ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-10 w-10 text-rose-600 dark:text-rose-400" />
              )}
              <div>
                <h1 className="text-2xl font-bold">
                  {result.passed ? 'Экзамен КИС АР СДАН' : 'Экзамен КИС АР НЕ СДАН'}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Результат: <strong>{result.score}</strong> из {result.totalQuestions} (порог:{' '}
                  {KIS_AR_PASS_THRESHOLD}) · Время: {formatTimer(result.elapsedSeconds)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={startNewExam}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                <RotateCcw className="h-4 w-4" />
                Новый экзамен
              </button>
              <Link
                to="/fpa"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                К разделу ФПА
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            Разбор ошибок ({wrongQuestions.length})
          </h2>
          {wrongQuestions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              Ни одной ошибки! Все 90 вопросов решены безупречно.
            </div>
          ) : (
            wrongQuestions.map((q) => (
              <QuestionCard
                key={q.id}
                badge={`Задание № ${q.id} · ${FPA_TOPIC_MAP[q.topicId]?.shortTitle ?? q.topicId}`}
                prompt={q.prompt}
                selectionType={q.selectionType}
                options={q.options}
                selected={finishedAnswers[q.id] ?? []}
                onToggleOption={() => {}}
                revealed={true}
                correctIndices={q.correctIndices}
                normRef={q.normRef}
                explanation={q.explanation}
                lawUpdateNote={q.lawUpdateNote}
                disabled={true}
              />
            ))
          )}
        </div>
      </div>
    )
  }

  // Pre-start Screen
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to="/fpa"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> К разделу ФПА
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <h1 className="text-2xl font-bold">Экзамен КИС АР</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Полная имитация первого этапа квалификационного экзамена по действующему Положению Минюста и ФПА РФ.
          </p>

          <ul className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            <li>• <strong>90 случайных вопросов</strong> из официальной базы 355 заданий ФПА РФ.</li>
            <li>• <strong>60 минут</strong> на выполнение (по истечении времени ответы фиксируются автоматически).</li>
            <li>• <strong>Проходной порог — 80</strong> правильных ответов.</li>
            <li>• В вопросах с множественным выбором ответ засчитывается только при точном совпадении всех выбранных вариантов.</li>
            <li>• Подсказки и нормы скрыты до завершения; все ошибки автоматически попадут в раздел «Работа над ошибками».</li>
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startNewExam}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Начать экзамен
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  const answeredCount = Object.values(session.answers).filter((a) => a.length > 0).length
  const isLowTime = remainingSec <= 300

  return (
    <div className="space-y-5">
      {/* Exam Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-bold ${
              isLowTime
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatTimer(remainingSec)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">
            Отвечено: <strong>{answeredCount}</strong> / {examQuestions.length}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const unanswered = examQuestions.length - answeredCount
            const msg =
              unanswered > 0
                ? `Остались без ответа ${unanswered} вопр. Завершить экзамен сейчас?`
                : 'Завершить экзамен и посмотреть результат?'
            if (window.confirm(msg)) {
              finishExam(session)
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
        >
          <Flag className="h-4 w-4" />
          Завершить экзамен
        </button>
      </div>

      {/* Active Question */}
      {currentQuestion && (
        <QuestionCard
          badge={`Вопрос ${session.currentIndex + 1} из ${examQuestions.length} (ФПА № ${currentQuestion.id})`}
          prompt={currentQuestion.prompt}
          selectionType={currentQuestion.selectionType}
          options={currentQuestion.options}
          selected={currentSelected}
          onToggleOption={handleToggleOption}
          revealed={false}
          correctIndices={currentQuestion.correctIndices}
        />
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          disabled={session.currentIndex === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад
        </button>

        <span className="hidden text-xs text-slate-400 sm:inline">
          Клавиши: 1–9/0 выбор · Enter / ← → переключение
        </span>

        <button
          type="button"
          onClick={goNext}
          disabled={session.currentIndex === examQuestions.length - 1}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
        >
          Далее
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 1-90 Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          Навигация по билету (1–{examQuestions.length})
        </div>
        <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-15">
          {examQuestions.map((q, idx) => {
            const hasAns = (session.answers[q.id]?.length ?? 0) > 0
            const isCurr = idx === session.currentIndex
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setSession({ ...session, currentIndex: idx })}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                  isCurr
                    ? 'bg-slate-900 text-white ring-2 ring-slate-400 dark:bg-slate-100 dark:text-slate-900'
                    : hasAns
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {idx + 1}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
