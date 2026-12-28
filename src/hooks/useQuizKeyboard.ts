import { useEffect } from 'react'

interface UseQuizKeyboardOptions {
  enabled: boolean
  optionCount: number
  onSelectOption: (optionIndex: number) => void
  onSubmitOrNext: () => void
  onPrev?: () => void
  onNext?: () => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export function useQuizKeyboard({
  enabled,
  optionCount,
  onSelectOption,
  onSubmitOrNext,
  onPrev,
  onNext,
}: UseQuizKeyboardOptions) {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditableTarget(e.target)) return

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key)
        if (idx <= optionCount) {
          e.preventDefault()
          onSelectOption(idx)
        }
        return
      }

      if (e.key === '0' && optionCount >= 10) {
        e.preventDefault()
        onSelectOption(10)
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        onSubmitOrNext()
        return
      }

      if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault()
        onPrev()
        return
      }

      if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault()
        onNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, optionCount, onSelectOption, onSubmitOrNext, onPrev, onNext])
}
