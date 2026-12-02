// @vitest-environment jsdom
/**
 * QuizEngine × Confetti：PACE · Echo 的结算彩纸只在「全对」时出现。
 * 锁定两件事：全对 → 挂载彩纸；有错 → 不挂载（不能给错的庆祝）。
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import QuizEngine, { type QuizItem } from './QuizEngine'

vi.mock('@/utils/speak', () => ({ speakText: vi.fn() }))
vi.mock('@/utils/lang', () => ({ pickLang: () => 'en' }))

const quiz: QuizItem[] = [
  { q: 'apple?', options: ['apple', 'banana'], answer: 0, explain: 'A', speakText: 'apple' },
  { q: 'cat?', options: ['dog', 'cat'], answer: 1, explain: 'B', speakText: 'cat' },
]

beforeAll(() => {
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(cleanup)

/** 走完 2 题；allCorrect=true 全点正确项，否则第一题故意点错 */
function finishQuiz(container: HTMLElement, allCorrect: boolean) {
  const answers = allCorrect ? [0, 1] : [1, 1]
  answers.forEach((ans, qi) => {
    const opts = container.querySelectorAll('.quiz-opt')
    fireEvent.click(opts[ans])
    const next = container.querySelector('.quiz-controls .btn')!
    fireEvent.click(next)
    void qi
  })
}

describe('QuizEngine · 全对彩纸', () => {
  it('全对：结果卡渲染彩纸', () => {
    const { container } = render(
      <QuizEngine quiz={quiz} mcStyle={{}} resultTitle="完成" resultLinks={null} onPick={() => {}} onFinish={() => {}} />,
    )
    finishQuiz(container, true)
    expect(container.querySelector('.result-card')).toBeTruthy()
    expect(container.querySelector('.confetti-container')).toBeTruthy()
  })

  it('有错：结果卡不渲染彩纸', () => {
    const { container } = render(
      <QuizEngine quiz={quiz} mcStyle={{}} resultTitle="完成" resultLinks={null} onPick={() => {}} onFinish={() => {}} />,
    )
    finishQuiz(container, false)
    expect(container.querySelector('.result-card')).toBeTruthy()
    expect(container.querySelector('.confetti-container')).toBeNull()
  })
})
