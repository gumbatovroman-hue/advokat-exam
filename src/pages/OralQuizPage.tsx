import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, RotateCcw } from 'lucide-react'
import { QuestionCard } from '../components/QuestionCard'
import { useProgress } from '../context/ProgressContext'
import { LAW_BRANCHES, LAW_BRANCH_MAP } from '../data/taxonomy'
import { useQuizKeyboard } from '../hooks/useQuizKeyboard'
import { loadAllMiniQuizzes } from '../lib/dataLoader'
import { buildOralQuiz, isAnswerCorrect } from '../lib/examEngine'
import type { BranchId, MiniQuizQuestion, OralQuizMode } from '../types/exam'

export function OralQuizPage() {
  const { progress, recordOralQuizAnswer } = useProgress()
  const [pool, setPool] = useState<MiniQuizQuestion[]>([])
  const [loading, setLoading] = useState(true)

  // Setup state
  const [mode, setMode] = useState<OralQuizMode>('random')
  const [count, setCount] = useState(30)
  const [branchId, setBranchId] = useState<BranchId>('civil-law')
  const [ticketNumber, setTicketNumber] = useState(1)

  // Active quiz state
  const [activeQueue, setActiveQueue] = useState<MiniQuizQuestion[] | null>(null)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number[]>([])
  const [revealed, setRevealed] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    loadAllMiniQuizzes()
      .then(setPool)
      .finally(() => setLoading(false))
  }, [])

  const mistakesCount = pool.filter((q) => progress.oralQuizStats[q.id]?.inMistakes).length

  const startQuiz = () => {
    const built = buildOralQuiz(
      pool,
      {
        mode,
        count: mode === 'random' ? count : undefined,
        branchId: mode === 'branch' ? branchId : undefined,
        ticketNumber: mode === 'ticket' ? ticketNumber : undefined,
      },
      progress,
    )
    setActiveQueue(built)
    setIndex(0)
    setSelected([])
    setRevealed(false)
    setCorrectCount(0)
    setFinished(false)
  }

  const current = activeQueue ? activeQueue[index] : undefined

  const handleToggleOption = useCallback(
    (optIdx: number) => {
      if (!current || revealed) return
      setSelected((prev) => {
        if (current.selectionType === 'single') return [optIdx]
        return prev.includes(optIdx)
          ? prev.filter((x) => x !== optIdx)
          : [...prev, optIdx].sort((a, b) => a - b)
      })
    },
    [current, revealed],
  )

  const handleCheck = useCallback(() => {
    if (!current || revealed || selected.length === 0) return
    const ok = isAnswerCorrect(selected, current.correctIndices)
    recordOralQuizAnswer(current.id, ok)
    setRevealed(true)
    if (ok) setCorrectCount((c) => c + 1)
  }, [current, revealed, selected, recordOralQuizAnswer])

  const handleNext = useCallback(() => {
    if (!activeQueue) return
    if (index + 1 >= activeQueue.length) {
      setFinished(true)
      return
    }
    setIndex((i) => i + 1)
    setSelected([])
    setRevealed(false)
  }, [activeQueue, index])

  const handleSubmitOrNext = useCallback(() => {
    if (!revealed) handleCheck()
    else handleNext()
  }, [revealed, handleCheck, handleNext])

  useQuizKeyboard({
    enabled: Boolean(activeQueue && current && !finished),
    optionCount: current?.options.length ?? 0,
    onSelectOption: handleToggleOption,
    onSubmitOrNext: handleSubmitOrNext,
  })

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Загрузка базы тестов по билетам (504 вопроса)...
      </div>
    )
  }

  // Setup Screen
  if (!activeQueue) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Общий тест по экзаменационным вопросам ({pool.length})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Проверочные вопросы по всем 42 билетам АПМО (168 устных вопросов). После каждого ответа можно открыть конспект.
          </p>
        </div>

        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Режим выборки
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ['random', 'Случайный микс по всем билетам'],
                  ['branch', 'По отрасли права'],
                  ['ticket', 'По конкретному билету (1–42)'],
                  ['mistakes', `Работа над ошибками (${mistakesCount})`],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-xl border p-3 text-left text-sm font-medium transition-colors ${
                    mode === m
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'random' && (
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Количество вопросов
              </div>
              <div className="flex flex-wrap gap-2">
                {[20, 30, 50, 90].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                      count === n
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {n} вопросов
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'branch' && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Отрасль права
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value as BranchId)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {LAW_BRANCHES.map((b) => {
                  const n = pool.filter((q) => q.branchId === b.id).length
                  return (
                    <option key={b.id} value={b.id}>
                      {b.title} ({n} вопр.)
                    </option>
                  )
                })}
              </select>
            </div>
          )}

          {mode === 'ticket' && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Номер билета (1–42)
              </label>
              <select
                value={ticketNumber}
                onChange={(e) => setTicketNumber(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {Array.from({ length: 42 }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num}>
                    Билет № {num} (12 вопросов)
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            disabled={mode === 'mistakes' && mistakesCount === 0}
            onClick={startQuiz}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
          >
            Начать тест
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  // Finished Screen
  if (finished || activeQueue.length === 0) {
    const pct =
      activeQueue.length > 0 ? Math.round((correctCount / activeQueue.length) * 100) : 0
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-2xl font-bold">Тест завершён</h1>
          <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
            Верно: {correctCount} из {activeQueue.length} ({pct}%)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveQueue(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
            >
              <RotateCcw className="h-4 w-4" />
              Новый тест
            </button>
            <Link
              to="/tickets"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              К билетам АПМО
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveQueue(null)}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Настройки теста
        </button>

        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-lg bg-slate-100 px-3 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {index + 1} / {activeQueue.length}
          </span>
          <span className="text-xs text-slate-500">Верно: {correctCount}</span>
        </div>
      </div>

      {current && (
        <>
          <QuestionCard
            badge={`Билет ${current.ticketNumber}, в. ${current.questionNumber} · ${LAW_BRANCH_MAP[current.branchId]?.shortTitle ?? ''}`}
            prompt={current.prompt}
            selectionType={current.selectionType}
            options={current.options}
            selected={selected}
            onToggleOption={handleToggleOption}
            revealed={revealed}
            correctIndices={current.correctIndices}
            normRef={current.normRef}
            explanation={current.explanation}
          />

          {revealed && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Нужно освежить теорию по этому вопросу?
              </span>
              <Link
                to={`/tickets/${current.oralId}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:underline dark:text-slate-100"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Открыть конспект (Билет {current.ticketNumber}, в. {current.questionNumber})
              </Link>
            </div>
          )}
        </>
      )}

      <div className="flex items-center justify-between">
        <span className="hidden text-xs text-slate-400 sm:inline">
          1–4 выбор · Enter проверить / далее
        </span>
        {!revealed ? (
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={handleCheck}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
          >
            <Check className="h-4 w-4" />
            Проверить
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            {index + 1 >= activeQueue.length ? 'Показать итог' : 'Следующий'}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
