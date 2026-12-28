import { useEffect, useRef, useState } from 'react'
import { Download, Trash2, Upload, CheckCircle2, XCircle } from 'lucide-react'
import { useProgress } from '../context/ProgressContext'
import { FPA_TOPICS, LAW_BRANCHES } from '../data/taxonomy'
import { loadFpaQuestions, loadTicketIndex } from '../lib/dataLoader'
import type { FpaQuestion, OralIndexItem } from '../types/exam'

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m} мин ${s.toString().padStart(2, '0')} с`
}

export function StatsPage() {
  const { progress, exportJson, importJson, resetProgress } = useProgress()
  const [fpaQuestions, setFpaQuestions] = useState<FpaQuestion[]>([])
  const [ticketIndex, setTicketIndex] = useState<OralIndexItem[]>([])
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadFpaQuestions().then(setFpaQuestions).catch(() => {})
    loadTicketIndex().then(setTicketIndex).catch(() => {})
  }, [])

  const handleExport = () => {
    const data = exportJson()
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `advokat-exam-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return
    const text = await file.text()
    const res = importJson(text)
    if (res.ok) {
      setImportMessage({ ok: true, text: 'Прогресс успешно импортирован.' })
    } else {
      setImportMessage({ ok: false, text: res.error })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleReset = () => {
    if (window.confirm('Сбросить всю статистику, историю экзаменов и отметки по билетам?')) {
      resetProgress()
      setImportMessage({ ok: true, text: 'Прогресс очищен.' })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Статистика и перенос данных</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Отслеживайте слабые темы и переносите прогресс между компьютером и телефоном через JSON-файл.
        </p>
      </div>

      {/* Backup Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">Резервная копия и перенос</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Прогресс хранится локально в браузере. Экспортируйте файл на компьютере и импортируйте на телефоне (или наоборот).
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" />
            Экспортировать JSON
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Upload className="h-4 w-4" />
            Импортировать JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => handleImportFile(e.target.files?.[0])}
          />

          <button
            type="button"
            onClick={handleReset}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-4 w-4" />
            Сбросить прогресс
          </button>
        </div>

        {importMessage && (
          <div
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-sm ${
              importMessage.ok
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            {importMessage.text}
          </div>
        )}
      </div>

      {/* Exam History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold">История экзаменов КИС АР</h2>
        {progress.examHistory.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Вы ещё не завершали ни одной симуляции экзамена КИС АР.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Дата</th>
                  <th className="py-2 pr-4">Результат</th>
                  <th className="py-2 pr-4">Статус</th>
                  <th className="py-2">Время</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {progress.examHistory.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                      {new Date(ex.date).toLocaleString('ru-RU', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">
                      {ex.score} / {ex.totalQuestions}
                    </td>
                    <td className="py-2.5 pr-4">
                      {ex.passed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Сдан
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <XCircle className="h-4 w-4" /> Не сдан
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400">
                      {formatDuration(ex.elapsedSeconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Topic & Branch Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold">Тесты ФПА по темам</h2>
          <div className="mt-4 space-y-3">
            {FPA_TOPICS.map((t) => {
              const items = fpaQuestions.filter((q) => q.topicId === t.id)
              const mastered = items.filter((q) => {
                const st = progress.fpaStats[q.id]
                return st && st.correct > 0 && !st.inMistakes
              }).length
              const pct = items.length > 0 ? Math.round((mastered / items.length) * 100) : 0
              return (
                <div key={t.id}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {t.shortTitle}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {mastered} / {items.length} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-slate-900 dark:bg-slate-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold">Устные билеты АПМО по отраслям</h2>
          <div className="mt-4 space-y-3">
            {LAW_BRANCHES.map((b) => {
              const items = ticketIndex.filter((q) => q.branchId === b.id)
              const learned = items.filter(
                (q) => progress.oralStatus[q.id]?.status === 'learned',
              ).length
              const pct = items.length > 0 ? Math.round((learned / items.length) * 100) : 0
              return (
                <div key={b.id}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {b.title}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {learned} / {items.length} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
