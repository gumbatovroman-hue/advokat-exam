import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Lightbulb,
  Scale,
} from 'lucide-react'
import { QuestionCard } from '../components/QuestionCard'
import { useProgress } from '../context/ProgressContext'
import { LAW_BRANCH_MAP } from '../data/taxonomy'
import { loadOralQuestion, loadTicketIndex } from '../lib/dataLoader'
import { isAnswerCorrect } from '../lib/examEngine'
import type { OralIndexItem, OralQuestion, OralStudyStatus } from '../types/exam'

const STATUS_OPTIONS: { value: OralStudyStatus; label: string }[] = [
  { value: 'unread', label: 'Не читал' },
  { value: 'reading', label: 'В процессе' },
  { value: 'review', label: 'Повторить' },
  { value: 'learned', label: 'Изучено' },
]

export function TicketQuestionPage() {
  const { id } = useParams<{ id: string }>()
  const { progress, setOralStatus, setOralNote, recordMiniQuizScore, recordOralQuizAnswer } =
    useProgress()

  const [question, setQuestion] = useState<OralQuestion | null>(null)
  const [indexList, setIndexList] = useState<OralIndexItem[]>([])
  const [loading, setLoading] = useState(true)

  // Embedded mini-quiz state
  const [miniSelected, setMiniSelected] = useState<Record<string, number[]>>({})
  const [miniRevealed, setMiniRevealed] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setMiniSelected({})
    setMiniRevealed({})
    Promise.all([loadOralQuestion(id), loadTicketIndex()])
      .then(([q, idx]) => {
        setQuestion(q ?? null)
        setIndexList(idx)
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Загрузка конспекта...</div>
  }

  if (!question) {
    return (
      <div className="space-y-4">
        <Link to="/tickets" className="inline-flex items-center gap-1.5 text-sm text-slate-500">
          <ArrowLeft className="h-4 w-4" /> К билетам АПМО
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm dark:border-slate-800 dark:bg-slate-900">
          Вопрос не найден.
        </div>
      </div>
    )
  }

  const currentIdx = indexList.findIndex((item) => item.id === question.id)
  const prevItem = currentIdx > 0 ? indexList[currentIdx - 1] : null
  const nextItem = currentIdx >= 0 && currentIdx + 1 < indexList.length ? indexList[currentIdx + 1] : null

  const saved = progress.oralStatus[question.id]
  const status: OralStudyStatus = saved?.status ?? 'unread'
  const note = saved?.note ?? ''

  const handleToggleMiniOption = (mqId: string, selType: 'single' | 'multiple', optIdx: number) => {
    if (miniRevealed[mqId]) return
    setMiniSelected((prev) => {
      const existing = prev[mqId] ?? []
      const next =
        selType === 'single'
          ? [optIdx]
          : existing.includes(optIdx)
            ? existing.filter((x) => x !== optIdx)
            : [...existing, optIdx].sort((a, b) => a - b)
      return { ...prev, [mqId]: next }
    })
  }

  const handleCheckMiniQuestion = (mqId: string, correctIndices: number[]) => {
    const sel = miniSelected[mqId] ?? []
    if (sel.length === 0 || miniRevealed[mqId]) return
    const ok = isAnswerCorrect(sel, correctIndices)
    recordOralQuizAnswer(mqId, ok)

    const nextRevealed = { ...miniRevealed, [mqId]: true }
    setMiniRevealed(nextRevealed)

    const allChecked = question.miniQuiz.every((m) => nextRevealed[m.id])
    if (allChecked) {
      const totalCorrect = question.miniQuiz.filter((m) =>
        isAnswerCorrect(miniSelected[m.id] ?? [], m.correctIndices),
      ).length
      recordMiniQuizScore(question.id, totalCorrect, question.miniQuiz.length)
    }
  }

  const allMiniDone = question.miniQuiz.every((m) => miniRevealed[m.id])
  const miniScore = allMiniDone
    ? question.miniQuiz.filter((m) =>
        isAnswerCorrect(miniSelected[m.id] ?? [], m.correctIndices),
      ).length
    : null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/tickets"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Все билеты АПМО
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
            Билет {question.ticketNumber} · Вопрос {question.questionNumber}
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {LAW_BRANCH_MAP[question.branchId]?.title}
          </span>
        </div>
      </div>

      {/* Question Header & Status */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h1 className="text-xl font-bold leading-snug text-slate-900 dark:text-slate-100 sm:text-2xl">
          {question.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Статус:</span>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setOralStatus(question.id, opt.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                status === opt.value
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Study Guide Content */}
      <article className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 leading-relaxed dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        {/* Summary */}
        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <BookOpen className="h-3.5 w-3.5" /> Суть вопроса
          </div>
          {question.answer.summary}
        </div>

        {/* Plan */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            План устного ответа
          </h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-800 dark:text-slate-200">
            {question.answer.plan.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </div>

        {/* Norms */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Ключевые нормы и источники
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {question.answer.norms.map((norm, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {norm}
              </span>
            ))}
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          {question.answer.sections.map((sec, idx) => (
            <section key={idx} className="space-y-1.5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {sec.heading}
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-[15px]">
                {sec.content}
              </p>
            </section>
          ))}
        </div>

        {/* Lawyer Role */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
            <Scale className="h-3.5 w-3.5" /> Роль и тактика адвоката
          </div>
          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {question.answer.lawyerRole}
          </p>
        </div>

        {/* Exam Tips */}
        {question.answer.examTips.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" /> На что обращает внимание комиссия
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-amber-950 dark:text-amber-200">
              {question.answer.examTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </article>

      {/* Personal Note */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <label
          htmlFor="oral-note"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        >
          Личная заметка к вопросу
        </label>
        <textarea
          id="oral-note"
          rows={2}
          value={note}
          onChange={(e) => setOralNote(question.id, e.target.value)}
          placeholder="Например: запомнить п. 12 ПП ВС № ... или свой пример из практики"
          className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-slate-400 dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      {/* Embedded Mini-Quiz */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Мини-тест по теме вопроса</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Закрепите прочитанный материал сразу после изучения конспекта
            </p>
          </div>
          {miniScore !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Результат: {miniScore} / {question.miniQuiz.length}
            </span>
          )}
        </div>

        {question.miniQuiz.map((mq, idx) => {
          const sel = miniSelected[mq.id] ?? []
          const rev = Boolean(miniRevealed[mq.id])
          return (
            <div key={mq.id} className="space-y-2">
              <QuestionCard
                badge={`Вопрос ${idx + 1} из ${question.miniQuiz.length}`}
                prompt={mq.prompt}
                selectionType={mq.selectionType}
                options={mq.options}
                selected={sel}
                onToggleOption={(optIdx) =>
                  handleToggleMiniOption(mq.id, mq.selectionType, optIdx)
                }
                revealed={rev}
                correctIndices={mq.correctIndices}
                normRef={mq.normRef}
                explanation={mq.explanation}
              />
              {!rev && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={sel.length === 0}
                    onClick={() => handleCheckMiniQuestion(mq.id, mq.correctIndices)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Проверить ответ
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </section>

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        {prevItem ? (
          <Link
            to={`/tickets/${prevItem.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Билет {prevItem.ticketNumber}, в. {prevItem.questionNumber}
          </Link>
        ) : (
          <div />
        )}

        {nextItem ? (
          <Link
            to={`/tickets/${nextItem.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            Билет {nextItem.ticketNumber}, в. {nextItem.questionNumber}
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <div />
        )}
      </div>
    </div>
  )
}
