import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { useQuizKeyboard } from '../useQuizKeyboard'

function Harness(props: {
  optionCount: number
  onSelectOption: (idx: number) => void
  onSubmitOrNext: () => void
}) {
  useQuizKeyboard({ ...props, enabled: true })
  return (
    <div>
      <input data-testid="search-input" />
      <textarea data-testid="note-area" />
    </div>
  )
}

describe('useQuizKeyboard', () => {
  it('fires option and submit handlers on document keydown', () => {
    const onSelectOption = vi.fn()
    const onSubmitOrNext = vi.fn()
    render(
      <Harness
        optionCount={10}
        onSelectOption={onSelectOption}
        onSubmitOrNext={onSubmitOrNext}
      />,
    )

    fireEvent.keyDown(document.body, { key: '1' })
    fireEvent.keyDown(document.body, { key: '0' })
    fireEvent.keyDown(document.body, { key: 'Enter' })

    expect(onSelectOption).toHaveBeenCalledWith(1)
    expect(onSelectOption).toHaveBeenCalledWith(10)
    expect(onSubmitOrNext).toHaveBeenCalledTimes(1)
  })

  it('ignores shortcuts when typing inside input or textarea', () => {
    const onSelectOption = vi.fn()
    const onSubmitOrNext = vi.fn()
    const { getByTestId } = render(
      <Harness
        optionCount={4}
        onSelectOption={onSelectOption}
        onSubmitOrNext={onSubmitOrNext}
      />,
    )

    fireEvent.keyDown(getByTestId('search-input'), { key: '2' })
    fireEvent.keyDown(getByTestId('search-input'), { key: 'Enter' })
    fireEvent.keyDown(getByTestId('note-area'), { key: '1' })
    fireEvent.keyDown(getByTestId('note-area'), { key: 'Enter' })

    expect(onSelectOption).not.toHaveBeenCalled()
    expect(onSubmitOrNext).not.toHaveBeenCalled()
  })
})
