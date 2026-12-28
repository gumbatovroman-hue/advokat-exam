import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, Clock, RotateCcw, Search } from 'lucide-react'
import { useProgress } from '../context/ProgressContext'
import { LAW_BRANCHES, LAW_BRANCH_MAP } from '../data/taxonomy'
import { loadTicketIndex } from '../lib/dataLoader'
import type { OralIndexItem, OralStudyStatus } from '../types/exam'

type ViewMode = 'tickets' | 'branches'

const STATUS_BADGES: Record<OralStudyStatus, { label: string; cls: string }> = {
  unread: {
    label: 'Не читал',
    cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  },
  reading: {
    label: 'В процессе',
    cls: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  learned: {
    label: 'Изучено',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  review: {
    label: 'Повторить',
    cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
}

export function TicketsCatalogPage() {
  const { progress } = useProgress()
  const [items, setItems] = useState<OralIndexItem[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<ViewMode>('tickets')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OralStudyStatus | 'all'>('all')

  useEffect(() => {
    loadTicketIndex()
      .then(setItems)
      .finally(() => setLoading(false))
  }, [])

  const getStatus = (id: string): OralStudyStatus =>
    progress.oralStatus[id]?.status ?? 'unread'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter !== 'all' && getStatus(item.id) !== statusFilter) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        `билет ${item.ticketNumber}`.includes(q) ||
        String(item.ticketNumber) === q ||
        (LAW_BRANCH_MAP[item.branchId]?.title.toLowerCase().includes(q) ?? false)
      )
    })
  }, [items, query, statusFilter, progress.oralStatus])

  const groupedByTicket = useMemo(() => {
    const map = new Map<number, OralIndexItem[]>()
    for (const item of filtered) {
      const list = map.get(item.ticketNumber) ?? []
      list.push(item)
      map.set(item.ticketNumber, list)
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [filtered])

  const groupedByBranch = useMemo(() => {
    return LAW_BRANCHES.map((b) => ({
      branch: b,
      items: filtered.filter((item) => item.branchId === b.id),
    })).filter((g) => g.items.length > 0)
  }, [filtered])

  const learnedTotal = items.filter((i) => getStatus(i.id) === 'learned').length

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Загрузка билетов АПМО...</div>
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Экзаменационные билеты АПМО (42 билета)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            168 устных вопросов с конспектами и мини-тестами для закрепления · Изучено: {learnedTotal} / {items.length}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setView('tickets')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              view === 'tickets'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            По билетам (1–42)
          </button>
          <button
            type="button"
            onClick={() => setView('branches')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              view === 'branches'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            По отраслям права
          </button>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по теме, номеру билета или отрасли права..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-slate-400 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'unread', 'reading', 'review', 'learned'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {st === 'all' ? 'Все' : STATUS_BADGES[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          По вашему запросу вопросов не найдено.
        </div>
      ) : view === 'tickets' ? (
        <div className="space-y-4">
          {groupedByTicket.map(([ticketNumber, qList]) => {
            const doneInTicket = qList.filter((q) => getStatus(q.id) === 'learned').length
            return (
              <div
                key={ticketNumber}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-bold">Билет № {ticketNumber}</h2>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Изучено {doneInTicket} / {qList.length}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {qList.map((q) => {
                    const st = getStatus(q.id)
                    const badge = STATUS_BADGES[st]
                    const quizScore = progress.oralStatus[q.id]?.lastMiniQuizScore
                    return (
                      <Link
                        key={q.id}
                        to={`/tickets/${q.id}`}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1 hover:opacity-80"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                              Вопрос {q.questionNumber}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {LAW_BRANCH_MAP[q.branchId]?.shortTitle}
                            </span>
                            {typeof quizScore === 'number' && (
                              <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                                Тест: {quizScore}/3
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                            {q.title}
                          </p>
                        </div>
                        <span className={`mt-1 shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByBranch.map(({ branch, items: bItems }) => {
            const doneCount = bItems.filter((q) => getStatus(q.id) === 'learned').length
            return (
              <div
                key={branch.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-bold">{branch.title}</h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {doneCount} / {bItems.length}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {bItems.map((q) => {
                    const st = getStatus(q.id)
                    const badge = STATUS_BADGES[st]
                    return (
                      <Link
                        key={q.id}
                        to={`/tickets/${q.id}`}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1 hover:opacity-80"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-semibold text-slate-400">
                            Билет {q.ticketNumber}, вопрос {q.questionNumber}
                          </span>
                          <p className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">
                            {q.title}
                          </p>
                        </div>
                        <span className={`mt-1 shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Legend icons used subtly */}
      <div className="hidden">
        <BookOpen />
        <CheckCircle2 />
        <Clock />
        <RotateCcw />
      </div>
    </div>
  )
}
