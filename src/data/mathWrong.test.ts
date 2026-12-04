// @vitest-environment jsdom
// 数学应用题错题本的回归测试（照 wordGuardStats.test.ts 模式）。
// 钉死：坏数据不崩、同 id 覆盖、100 条上限、稳定快照、订阅/退订、跨标签页 storage。

import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MATH_WRONG_KEY, readMathWrong, writeMathWrong, recordMathWrong,
  clearMathWrong, getMathWrongSnapshot, subscribeMathWrong,
  type MathWrongItem,
} from './mathWrong'

const item = (id: string, at: number): MathWrongItem => ({
  id, stem: `${id} 题干`, given: '3', answer: '2', step: 'answer', at,
})

beforeEach(() => {
  localStorage.clear()
  clearMathWrong() // 同时把模块级 snapshot 缓存重置为 []
})

describe('mathWrong · 错题本', () => {
  it('读/写/清空：坏 JSON 与非数组都回退空数组', () => {
    expect(readMathWrong()).toEqual([])
    localStorage.setItem(MATH_WRONG_KEY, '{bad json')
    expect(readMathWrong()).toEqual([])
    localStorage.setItem(MATH_WRONG_KEY, '{"not":"array"}')
    expect(readMathWrong()).toEqual([])

    writeMathWrong([item('a', 1), item('b', 2)])
    expect(readMathWrong().map((w) => w.id)).toEqual(['b', 'a']) // 按 at 倒序
    clearMathWrong()
    expect(readMathWrong()).toEqual([])
  })

  it('recordMathWrong：同 id 覆盖（只留最近一次），最多 100 条', () => {
    recordMathWrong(item('a', 1))
    recordMathWrong(item('a', 5)) // 覆盖
    const list = readMathWrong()
    expect(list).toHaveLength(1)
    expect(list[0].at).toBe(5)

    for (let i = 0; i < 150; i++) recordMathWrong(item(`w${i}`, i + 10))
    const clipped = readMathWrong()
    expect(clipped).toHaveLength(100)
    expect(clipped[0].at).toBe(159) // 最新的在最前
  })

  it('稳定快照：同一引用，写入后换引用（防 React 18 无限重渲染）', () => {
    const s1 = getMathWrongSnapshot()
    expect(getMathWrongSnapshot()).toBe(s1)
    recordMathWrong(item('x', 1))
    expect(getMathWrongSnapshot()).not.toBe(s1)
    expect(getMathWrongSnapshot()).toHaveLength(1)
  })

  it('订阅：写入触发同页通知，退订后不再触发', () => {
    const onChange = vi.fn()
    const unsubscribe = subscribeMathWrong(onChange)
    recordMathWrong(item('y', 1))
    expect(onChange).toHaveBeenCalledTimes(1)
    unsubscribe()
    recordMathWrong(item('z', 2))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('跨标签页 storage 事件：只认本 key，且丢弃缓存重读', () => {
    const onChange = vi.fn()
    const unsubscribe = subscribeMathWrong(onChange)
    // 预热缓存
    expect(getMathWrongSnapshot()).toEqual([])

    window.dispatchEvent(new StorageEvent('storage', {
      key: 'other-key', newValue: '[]',
    }))
    expect(onChange).not.toHaveBeenCalled()

    localStorage.setItem(MATH_WRONG_KEY, JSON.stringify([item('ext', 9)]))
    window.dispatchEvent(new StorageEvent('storage', {
      key: MATH_WRONG_KEY, newValue: localStorage.getItem(MATH_WRONG_KEY),
    }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(getMathWrongSnapshot()[0].id).toBe('ext') // 缓存已丢弃并重读
    unsubscribe()
  })

  it('写不进 localStorage 也不抛（内存快照仍更新）', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => writeMathWrong([item('q', 1)])).not.toThrow()
    expect(getMathWrongSnapshot()[0].id).toBe('q')
    spy.mockRestore()
  })
})
