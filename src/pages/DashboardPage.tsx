import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  RotateCcw,
} from 'lucide-react'
import { useProgress } from '../context/ProgressContext'
import { loadFpaQuestions, loadTicketIndex } from '../lib/dataLoader'
import { loadActiveExamSession } from '../lib/progressStore'

export function DashboardPage() {
  const { progress } = useProgress()
  const [fpaTotal, setFpaTotal] = useState(355)
  const [oralTotal, setOralTotal] = useState(168)
  const [hasActiveExam, setHasActiveExam] = useState(false)

  useEffect(() => {
    setHasActiveExam(loadActiveExamSession() !== null)
    loadFpaQuestions()
      .then((q) => setFpaTotal(q.length))
      .catch(() => {})
    loadTicketIndex()
      .then((idx) => setOralTotal(idx.length))
      .catch(() => {})
  }, [])

  const fpaEntries = Object.values(progress.fpaStats)
  const fpaSolved = fpaEntries.filter((s) => s.attempts > 0).length
  const fpaCorrectOnce = fpaEntries.filter((s) => s.correct > 0 && !s.inMistakes).length
  const fpaMistakes = fpaEntries.filter((s) => s.inMistakes).length

  const lastExam = progress.examHistory[0] ?? null
  const passedExams = progress.examHistory.filter((e) => e.passed).length

  const oralEntries = Object.values(progress.oralStatus)
  const oralLearned = oralEntries.filter((o) => o.status === 'learned').length
  const oralReview = oralEntries.filter((o) => o.status === 'review').length

  const oralQuizEntries = Object.values(progress.oralQuizStats)
  const oralQuizAttempts = oralQuizEntries.reduce((acc, s) => acc + s.attempts, 0)
  const oralQuizCorrect = oralQuizEntries.reduce((acc, s) => acc + s.correct, 0)
  const oralQuizAccuracy =
    oralQuizAttempts > 0 ? Math.round((oralQuizCorrect / oralQuizAttempts) * 100) : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Подготовка к экзамену адвоката</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Единая база тестирования ФПА РФ (355 заданий, КИС АР 90/60/80) и 42 устных билета АПМО (168 вопросов)
        </p>
      </div>

      {hasActiveExam && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700/60 dark:bg-amber-950/40">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <div>
              <div className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Есть незавершённый экзамен КИС АР
              </div>
              <div className="text-xs text-amber-800 dark:text-amber-300">
                Таймер и выбранные ответы сохранены — можно продолжить с того же места.
              </div>
            </div>
          </div>
          <Link
            to="/fpa/exam"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            Продолжить экзамен
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Тесты ФПА освоено</span>
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {fpaCorrectOnce} <span className="text-base font-normal text-slate-400">/ {fpaTotal}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-slate-900 dark:bg-slate-100"
              style={{ width: `${Math.round((fpaCorrectOnce / Math.max(fpaTotal, 1)) * 100)}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Решено: {fpaSolved} · Ошибок: {fpaMistakes}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Последний КИС АР</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {lastExam ? (
              <>
                {lastExam.score}{' '}
                <span className="text-base font-normal text-slate-400">
                  / {lastExam.totalQuestions}
                </span>
              </>
            ) : (
              <span className="text-lg font-medium text-slate-400">Нет попыток</span>
            )}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {lastExam
              ? `${lastExam.passed ? 'Сдан' : 'Не сдан'} · Всего сдано: ${passedExams} из ${progress.examHistory.length}`
              : 'Порог сдачи: 80 из 90 за 60 мин'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Устные билеты АПМО</span>
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {oralLearned} <span className="text-base font-normal text-slate-400">/ {oralTotal}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
              style={{ width: `${Math.round((oralLearned / Math.max(oralTotal, 1)) * 100)}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            На повторении: {oralReview}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Тест по билетам (504)</span>
            <Layers className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {oralQuizAccuracy !== null ? (
              `${oralQuizAccuracy}%`
            ) : (
              <span className="text-lg font-medium text-slate-400">—</span>
            )}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {oralQuizAttempts > 0
              ? `Ответов: ${oralQuizAttempts} (верно ${oralQuizCorrect})`
              : 'Мини-тесты всех 42 билетов'}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Link
          to="/fpa/exam"
          className="group flex flex-col justify-between rounded-2xl border border-slate-900 bg-slate-900 p-6 text-white transition-transform hover:-translate-y-0.5 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium dark:bg-slate-900/10">
              <Clock className="h-3.5 w-3.5" />
              Имитация КИС АР
            </div>
            <h2 className="mt-3 text-xl font-bold">Начать экзамен (90 вопросов · 60 мин)</h2>
            <p className="mt-1.5 text-sm text-slate-300 dark:text-slate-600">
              Случайная выборка из 355 официальных заданий ФПА, без подсказок, порог сдачи — 80 правильных ответов.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
            Перейти к экзамену
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        <div className="grid gap-4">
          <Link
            to={fpaMistakes > 0 ? '/fpa/study?mode=mistakes' : '/fpa'}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                <RotateCcw className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold">
                  {fpaMistakes > 0 ? `Работа над ошибками ФПА (${fpaMistakes})` : 'Обучение по темам ФПА'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {fpaMistakes > 0
                    ? 'Повторить задания, в которых были допущены ошибки'
                    : '10 тематических блоков с разбором норм 63-ФЗ и КПЭА'}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>

          <Link
            to="/tickets"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold">Читать билеты АПМО (1–42)</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  168 конспектов с планом ответа, нормами и мини-тестом в конце
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>

          <Link
            to="/oral-quiz"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold">Общий тест по экзаменационным вопросам</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  504 вопроса по всем отраслям права: микс, по отрасли или по билету
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
        </div>
      </div>
    </div>
  )
}
