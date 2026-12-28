import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Shuffle } from 'lucide-react'
import { QuestionCard } from '../components/QuestionCard'
import { useProgress } from '../context/ProgressContext'
import { FPA_TOPIC_MAP } from '../data/taxonomy'
import { useQuizKeyboard } from '../hooks/useQuizKeyboard'
import { loadFpaQuestions } from '../lib/dataLoader'
import { filterFpaQuestions, isAnswerCorrect, shuffleArray } from '../lib/examEngine'
import type { FpaQuestion, FpaStudyMode, FpaTopicId } from '../types/exam'

const MODE_LABELS: Record<FpaStudyMode, string> = {
  all: 'Сплошной прогон (1–355)',
  topic: 'Обучение по теме',
  mistakes: 'Работа над ошибками',
  unanswered: 'Непройденные вопросы',
  favorites: 'Избранные вопросы',
}

export function FpaStudyPage() {
  const [searchParams] = useSearchParams()
  const mode = (searchParams.get('mode') as FpaStudyMode) || 'all'
  const topicParam = searchParams.get('topic') || undefined

  const { progress, recordFpaAnswer, toggleFpaFavorite } = useProgress()
  const [queue, setQueue] = useState<FpaQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number[]>([])
  const [revealed, setRevealed] = useState(false)
  const [sessionCorrect, setSessionCorrect] = useState(0)
  const [sessionTotal, setSessionTotal] = useState(0)

  useEffect(() => {
    setLoading(true)
    loadFpaQuestions()
      .then((all) => {
        const filtered = filterFpaQuestions(all, mode, progress, topicParam)
        setQueue(filtered)
        setIndex(0)
        setSelected([])
        setRevealed(false)
        setSessionCorrect(0)
        setSessionTotal(0)
      })
      .finally(() => setLoading(false))
    // Intentionally snapshot filter at session start so mistakes don't shift indices mid-question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, topicParam])

  const current = queue[index]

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
    recordFpaAnswer(current.id, ok)
    setRevealed(true)
    setSessionTotal((n) => n + 1)
    if (ok) setSessionCorrect((n) => n + 1)
  }, [current, revealed, selected, recordFpaAnswer])

  const handleNext = useCallback(() => {
    if (index + 1 >= queue.length) return
    setIndex((i) => i + 1)
    setSelected([])
    setRevealed(false)
  }, [index, queue.length])

  const handlePrev = useCallback(() => {
    if (index <= 0) return
    setIndex((i) => i - 1)
    setSelected([])
    setRevealed(false)
  }, [index])

  const handleSubmitOrNext = useCallback(() => {
    if (!revealed) {
      handleCheck()
    } else {
      handleNext()
    }
  }, [revealed, handleCheck, handleNext])

  useQuizKeyboard({
    enabled: Boolean(current),
    optionCount: current?.options.length ?? 0,
    onSelectOption: handleToggleOption,
    onSubmitOrNext: handleSubmitOrNext,
    onPrev: handlePrev,
    onNext: revealed ? handleNext : undefined,
  })

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Загрузка вопросов...</div>
  }

  const headerTitle =
    mode === 'topic' && topicParam && FPA_TOPIC_MAP[topicParam as FpaTopicId]
      ? FPA_TOPIC_MAP[topicParam as FpaTopicId].title
      : MODE_LABELS[mode]

  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Link
          to="/fpa"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> К разделу ФПА
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-lg font-semibold">{headerTitle}</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            В этом наборе сейчас нет вопросов. Отличный результат — выберите другой режим или тему.
          </p>
          <Link
            to="/fpa"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white dark:bg-slate-100 dark:text-slate-900"
          >
            Выбрать режим
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/fpa"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> К разделу ФПА
          </Link>
          <h1 className="mt-1 text-xl font-bold">{headerTitle}</h1>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-lg bg-slate-100 px-3 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {index + 1} / {queue.length}
          </span>
          {sessionTotal > 0 && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Сессия: {sessionCorrect}/{sessionTotal}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setQueue((q) => shuffleArray(q))
              setIndex(0)
              setSelected([])
              setRevealed(false)
            }}
            title="Перемешать вопросы"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Перемешать
          </button>
        </div>
      </div>

      {current && (
        <QuestionCard
          badge={`Задание ФПА № ${current.id} · ${FPA_TOPIC_MAP[current.topicId]?.shortTitle ?? ''}`}
          prompt={current.prompt}
          selectionType={current.selectionType}
          options={current.options}
          selected={selected}
          onToggleOption={handleToggleOption}
          revealed={revealed}
          correctIndices={current.correctIndices}
          normRef={current.normRef}
          explanation={current.explanation}
          lawUpdateNote={current.lawUpdateNote}
          favorite={Boolean(progress.fpaStats[current.id]?.favorite)}
          onToggleFavorite={() => toggleFpaFavorite(current.id)}
        />
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handlePrev}
          disabled={index === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад
        </button>

        <span className="hidden text-xs text-slate-400 sm:inline">
          1–9/0 выбор · Enter проверить / далее
        </span>

        {!revealed ? (
          <button
            type="button"
            onClick={handleCheck}
            disabled={selected.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
          >
            <Check className="h-4 w-4" />
            Проверить
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            disabled={index + 1 >= queue.length}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
          >
            {index + 1 >= queue.length ? 'Конец набора' : 'Следующий'}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
