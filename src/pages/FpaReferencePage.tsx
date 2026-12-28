import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Search, AlertTriangle } from 'lucide-react'
import { FPA_TOPICS, FPA_TOPIC_MAP } from '../data/taxonomy'
import { loadFpaQuestions } from '../lib/dataLoader'
import type { FpaQuestion } from '../types/exam'

export function FpaReferencePage() {
  const [questions, setQuestions] = useState<FpaQuestion[]>([])
  const [query, setQuery] = useState('')
  const [topicFilter, setTopicFilter] = useState<string>('all')

  useEffect(() => {
    loadFpaQuestions().then(setQuestions).catch(() => {})
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return questions.filter((item) => {
      if (topicFilter !== 'all' && item.topicId !== topicFilter) return false
      if (!q) return true
      return (
        String(item.id) === q ||
        item.prompt.toLowerCase().includes(q) ||
        item.normRef.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q) ||
        item.options.some((o) => o.text.toLowerCase().includes(q))
      )
    })
  }, [questions, query, topicFilter])

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/fpa"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> К разделу ФПА
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Справочник 355 заданий ФПА</h1>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по номеру (напр. 164), тексту вопроса или статье закона..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-slate-400 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none dark:border-slate-800 dark:bg-slate-900"
        >
          <option value="all">Все темы ({questions.length})</option>
          {FPA_TOPICS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.shortTitle}
            </option>
          ))}
        </select>
      </div>

      <div className="text-xs text-slate-500 dark:text-slate-400">
        Найдено заданий: {filtered.length}
      </div>

      <div className="space-y-3">
        {filtered.slice(0, 100).map((item) => (
          <details
            key={item.id}
            className="group rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <summary className="cursor-pointer list-none">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="mr-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    № {item.id}
                  </span>
                  <span className="text-xs text-slate-400">
                    {FPA_TOPIC_MAP[item.topicId]?.shortTitle}
                  </span>
                  <p className="mt-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.prompt}
                  </p>
                </div>
              </div>
            </summary>

            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {item.options.map((opt) => {
                const isCorr = item.correctIndices.includes(opt.index)
                return (
                  <div
                    key={opt.index}
                    className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm ${
                      isCorr
                        ? 'bg-emerald-50 font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-mono text-xs">{opt.index})</span>
                    <span className="flex-1">{opt.text}</span>
                    {isCorr && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
                  </div>
                )
              })}

              <div className="pt-2 text-xs text-slate-500 dark:text-slate-400">
                <strong>Норма:</strong> {item.normRef}
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {item.explanation}
              </p>
              {item.lawUpdateNote && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{item.lawUpdateNote}</span>
                </div>
              )}
            </div>
          </details>
        ))}

        {filtered.length > 100 && (
          <div className="text-center text-xs text-slate-500">
            Показаны первые 100 из {filtered.length} результатов — уточните поиск или выберите тему.
          </div>
        )}
      </div>
    </div>
  )
}
