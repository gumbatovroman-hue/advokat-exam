import { AlertTriangle, CheckCircle2, Star, XCircle } from 'lucide-react'
import type { FpaOption, SelectionType } from '../types/exam'
import { isAnswerCorrect } from '../lib/examEngine'

interface QuestionCardProps {
  badge?: string
  prompt: string
  selectionType: SelectionType
  options: FpaOption[]
  selected: number[]
  onToggleOption: (index: number) => void
  revealed: boolean
  correctIndices: number[]
  normRef?: string
  explanation?: string
  lawUpdateNote?: string
  favorite?: boolean
  onToggleFavorite?: () => void
  disabled?: boolean
}

export function QuestionCard({
  badge,
  prompt,
  selectionType,
  options,
  selected,
  onToggleOption,
  revealed,
  correctIndices,
  normRef,
  explanation,
  lawUpdateNote,
  favorite,
  onToggleFavorite,
  disabled = false,
}: QuestionCardProps) {
  const isMultiple = selectionType === 'multiple'
  const isCorrect = revealed ? isAnswerCorrect(selected, correctIndices) : false

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {badge && (
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {badge}
            </span>
          )}
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              isMultiple
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {isMultiple ? 'Выберите несколько вариантов' : 'Выберите один вариант'}
          </span>
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={favorite ? 'Убрать из избранного' : 'Добавить в избранное'}
            className={`rounded-lg p-1.5 transition-colors ${
              favorite
                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`h-5 w-5 ${favorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <h2 className="mb-5 whitespace-pre-line text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100 sm:text-lg">
        {prompt}
      </h2>

      <div className="space-y-2.5">
        {options.map((opt) => {
          const isSelected = selected.includes(opt.index)
          const isOptCorrect = correctIndices.includes(opt.index)

          let cardClass =
            'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'

          if (revealed) {
            if (isOptCorrect && isSelected) {
              cardClass =
                'border-emerald-500 bg-emerald-50/80 dark:border-emerald-500/70 dark:bg-emerald-950/40'
            } else if (isOptCorrect && !isSelected) {
              cardClass =
                'border-emerald-400 border-dashed bg-emerald-50/40 dark:border-emerald-600 dark:bg-emerald-950/20'
            } else if (!isOptCorrect && isSelected) {
              cardClass =
                'border-rose-500 bg-rose-50/80 dark:border-rose-500/70 dark:bg-rose-950/40'
            } else {
              cardClass = 'border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900'
            }
          } else if (isSelected) {
            cardClass =
              'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900 dark:border-slate-200 dark:bg-slate-100/10 dark:ring-slate-200'
          }

          return (
            <button
              key={opt.index}
              type="button"
              disabled={disabled || revealed}
              onClick={() => onToggleOption(opt.index)}
              className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${cardClass} ${
                disabled || revealed ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center text-xs font-semibold ${
                  isMultiple ? 'rounded-md' : 'rounded-full'
                } ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {opt.index}
              </span>
              <span className="flex-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                {opt.text}
              </span>
              {revealed && isOptCorrect && (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {revealed && !isOptCorrect && isSelected && (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          )
        })}
      </div>

      {revealed && (
        <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2 text-sm font-semibold">
            {isCorrect ? (
              <span className="text-emerald-700 dark:text-emerald-400">Верно</span>
            ) : (
              <span className="text-rose-700 dark:text-rose-400">
                Неверно · Правильный ответ: {correctIndices.join(', ')}
              </span>
            )}
          </div>

          {normRef && (
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Норма: <span className="text-slate-800 dark:text-slate-200">{normRef}</span>
            </div>
          )}

          {explanation && (
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {explanation}
            </p>
          )}

          {lawUpdateNote && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <span className="font-semibold">Изменение законодательства: </span>
                {lawUpdateNote}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
