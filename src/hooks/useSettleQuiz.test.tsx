// @vitest-environment jsdom
// useSettleQuiz 是测验结算的唯一编排点（加星 / 错题 / SRS）。
// 钉死两个会直接伤到孩子的点：
//   ① 同一词被多题重复考只记一次 SRS，不让盒子来回升降；
//   ② 交卷加星与错题释义（词表没有时用词典兜底，不能出现无释义裸词）。

import { beforeEach, describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useSettleQuiz } from './useSettleQuiz'
import { useCourseStore } from '@/store/useCourseStore'

const setup = () =>
  renderHook(() => useSettleQuiz({ module: 'starlight', from: 'Module 1 · Lesson 1' }))

beforeEach(() => {
  localStorage.clear()
  useCourseStore.getState().resetAll()
})

describe('useSettleQuiz · SRS 去重', () => {
  it('同一词重复作答只 recordReview 一次（reviews 不跳）', () => {
    const { result } = setup()
    result.current.recordPick('doll', true)
    expect(useCourseStore.getState().srsCards.doll.reviews).toBe(1)
    result.current.recordPick('doll', false)
    expect(useCourseStore.getState().srsCards.doll.reviews).toBe(1)
  })

  it('restart 后同一词可再次结算（下一轮测验不继承上一轮的去重）', () => {
    const { result } = setup()
    result.current.recordPick('doll', true)
    result.current.restart()
    result.current.recordPick('doll', true)
    expect(useCourseStore.getState().srsCards.doll.reviews).toBe(2)
  })

  it('不同词互不影响', () => {
    const { result } = setup()
    result.current.recordPick('doll', true)
    result.current.recordPick('ball', true)
    expect(useCourseStore.getState().srsCards.doll.reviews).toBe(1)
    expect(useCourseStore.getState().srsCards.ball.reviews).toBe(1)
  })
})

describe('useSettleQuiz · 交卷结算', () => {
  it('全对给 5 星，且不为错题本塞入任何词', () => {
    const { result } = setup()
    result.current.settle(3, 3, [])
    expect(useCourseStore.getState().totalStars).toBe(5)
    expect(useCourseStore.getState().wrongWords).toHaveLength(0)
  })

  it('错词优先取词表释义与 emoji', () => {
    const { result } = setup()
    result.current.settle(1, 3, ['doll'], [{ en: 'Doll', zh: '洋娃娃', emoji: '🧸' }])
    const w = useCourseStore.getState().wrongWords[0]
    expect(w.en).toBe('Doll')
    expect(w.zh).toBe('洋娃娃')
    expect(w.emoji).toBe('🧸')
  })

  it('词表查不到的错词用词典兜底中文，不是空白', () => {
    const { result } = setup()
    result.current.settle(1, 3, ['doll'])
    const w = useCourseStore.getState().wrongWords[0]
    expect(w.zh.length).toBeGreaterThan(0)
    expect(w.emoji).toBe('📖')
  })

  it('after 回调在结算中恰好执行一次', () => {
    const { result } = setup()
    let called = 0
    result.current.settle(2, 2, [], [], () => {
      called += 1
    })
    expect(called).toBe(1)
  })
})
