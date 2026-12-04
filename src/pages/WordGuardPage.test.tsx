// @vitest-environment jsdom
/**
 * WordGuardPage 回流单测：游戏在 iframe 里跑，jsdom 无法加载，
 * 所以 mock 掉 WordGuardIframe、捕获 onAnswer/onSettled 直接调用，
 * 钉死「答题回流错题本 + 活动记录」「结算加星 + 结算卡」两段数据链。
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import WordGuardPage from './WordGuardPage'
import { useCourseStore } from '@/store/useCourseStore'

// 捕获 iframe 传给父页的两个回调
let captured: {
  onAnswer: (a: { en: string; zh: string; correct: boolean; ms: number }) => void
  onSettled: (r: { win: boolean; kills: number; correct: number; total: number }) => void
} | null = null

vi.mock('@/components/WordGuardIframe', () => ({
  default: (props: typeof captured) => {
    captured = props
    return <div data-testid="mock-iframe" />
  },
}))

beforeAll(() => {
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

beforeEach(() => {
  localStorage.clear()
  useCourseStore.getState().resetAll()
  captured = null
})

afterEach(cleanup)

function enterGame() {
  const utils = render(
    <MemoryRouter>
      <WordGuardPage />
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByTestId('wg-mode-solo'))
  fireEvent.click(screen.getByRole('button', { name: /开始守卫/ }))
  return utils
}

/** 直接调 mock 捕获的回调会绕过 fireEvent 的 act 包裹，状态更新需手动 act */
function invoke(kind: 'answer' | 'settled', payload: Record<string, unknown>) {
  act(() => {
    if (kind === 'answer') {
      const p = payload as { en: string; zh: string; correct: boolean; ms: number }
      captured!.onAnswer(p)
    } else {
      const p = payload as { win: boolean; kills: number; correct: number; total: number }
      captured!.onSettled(p)
    }
  })
}

describe('WordGuardPage · 数据回流', () => {
  it('答对：只记统计与周报活动，不进错词本', () => {
    enterGame()
    expect(captured).not.toBeNull()
    invoke('answer', { en: 'cat', zh: '猫', correct: true, ms: 800 })
    const s = useCourseStore.getState()
    expect(s.wrongWords.filter((w) => w.en === 'cat')).toHaveLength(0)
    expect(s.activityLog).toBeTruthy()
  })

  it('答错：错题进错题本（module=wordguard），同词不重复', () => {
    enterGame()
    invoke('answer', { en: 'dog', zh: '狗', correct: false, ms: 1200 })
    invoke('answer', { en: 'dog', zh: '狗', correct: false, ms: 900 })
    const wrong = useCourseStore.getState().wrongWords.filter((w) => w.en === 'dog')
    expect(wrong).toHaveLength(1)
    expect(wrong[0].module).toBe('wordguard')
    expect(wrong[0].from).toBe('单词守卫战')
  })

  it('结算：按 quizStars 加星并渲染结算卡与星数', () => {
    enterGame()
    const before = useCourseStore.getState().totalStars
    invoke('settled', { win: true, kills: 4, correct: 5, total: 5 })
    // 全对 = 5 星
    expect(useCourseStore.getState().totalStars).toBe(before + 5)
    expect(screen.getByTestId('wg-result')).toBeTruthy()
    expect(screen.getByTestId('wg-stars').textContent).toBe('★★★★★')
  })

  it('空 en 的答题被忽略（不污染错题本）', () => {
    enterGame()
    invoke('answer', { en: '', zh: '', correct: false, ms: 0 })
    expect(useCourseStore.getState().wrongWords).toHaveLength(0)
  })
})
