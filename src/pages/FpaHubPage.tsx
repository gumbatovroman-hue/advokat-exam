import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock,
  RotateCcw,
  Star,
  BookMarked,
  Sparkles,
  ArrowRight,
  Search,
} from 'lucide-react'
import { useProgress } from '../context/ProgressContext'
import { FPA_TOPICS } from '../data/taxonomy'
import { loadFpaQuestions } from '../lib/dataLoader'
import type { FpaQuestion } from '../types/exam'

export function FpaHubPage() {
  const { progress } = useProgress()
  const [questions, setQuestions] = useState<FpaQuestion[]>([])

  useEffect(() => {
    loadFpaQuestions().then(setQuestions).catch(() => {})
  }, [])

  const mistakesCount = questions.filter((q) => progress.fpaStats[q.id]?.inMistakes).length
  const unansweredCount = questions.filter(
    (q) => !progress.fpaStats[q.id] || progress.fpaStats[q.id].attempts === 0,
  ).length
  const favoritesCount = questions.filter((q) => progress.fpaStats[q.id]?.favorite).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Тестирование ФПА РФ (355 заданий)</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Официальная редакция от 21.08.2025 (действует с 01.09.2025). На ПК работают клавиши 1–9, 0 и Enter.
        </p>
      </div>

      {/* Mode Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/fpa/exam"
          className="flex flex-col justify-between rounded-2xl border border-slate-900 bg-slate-900 p-5 text-white transition-transform hover:-translate-y-0.5 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
        >
          <div>
            <Clock className="h-6 w-6" />
            <h2 className="mt-3 text-lg font-bold">Экзамен КИС АР</h2>
            <p className="mt-1 text-xs text-slate-300 dark:text-slate-600">
              90 случайных вопросов · 60 минут · порог 80/90 · без подсказок
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
            Начать экзамен <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          to="/fpa/study?mode=mistakes"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-rose-300 hover:bg-rose-50/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-800"
        >
          <div>
            <RotateCcw className="h-6 w-6 text-rose-600 dark:text-rose-400" />
            <h2 className="mt-3 text-lg font-semibold">Работа над ошибками</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Задания с ошибками в обучении или на экзамене ({mistakesCount})
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">
            Разобрать ({mistakesCount}) <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          to="/fpa/study?mode=unanswered"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        >
          <div>
            <Sparkles className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            <h2 className="mt-3 text-lg font-semibold">Непройденные</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Вопросы, на которые вы ещё ни разу не отвечали ({unansweredCount})
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Тренировать ({unansweredCount}) <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          to="/fpa/study?mode=favorites"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-800"
        >
          <div>
            <Star className="h-6 w-6 text-amber-500" />
            <h2 className="mt-3 text-lg font-semibold">Избранные</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Сложные вопросы, отмеченные звёздочкой ({favoritesCount})
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Открыть ({favoritesCount}) <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          to="/fpa/study?mode=all"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        >
          <div>
            <BookMarked className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <h2 className="mt-3 text-lg font-semibold">Сплошной прогон (1–355)</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Последовательное обучение по всем заданиям с мгновенной проверкой
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Начать обучение <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          to="/fpa/reference"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
        >
          <div>
            <Search className="h-6 w-6 text-slate-600 dark:text-slate-300" />
            <h2 className="mt-3 text-lg font-semibold">Справочник всех 355 заданий</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Быстрый поиск по тексту, номеру задания или статье закона с ключами
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            Открыть справочник <ArrowRight className="h-4 w-4" />
          </div>
        </Link>
      </div>

      {/* Topics List */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">Обучение по тематическим блокам</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {FPA_TOPICS.map((topic) => {
            const topicItems = questions.filter((q) => q.topicId === topic.id)
            const mastered = topicItems.filter((q) => {
              const st = progress.fpaStats[q.id]
              return st && st.correct > 0 && !st.inMistakes
            }).length
            const pct = topicItems.length > 0 ? Math.round((mastered / topicItems.length) * 100) : 0

            return (
              <Link
                key={topic.id}
                to={`/fpa/study?mode=topic&topic=${topic.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {topic.title}
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {topicItems.length} вопр.
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {topic.description}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-slate-900 dark:bg-slate-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {mastered}/{topicItems.length}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
