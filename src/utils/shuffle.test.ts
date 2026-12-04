// 洗牌公平性回归：bookQuiz 曾用 sort(() => Math.random()-0.5) 有偏洗牌，
// 元素落首位概率显著不均（中间元素几乎到不了两端）。统一 Fisher–Yates 后，
// 大样本下每个元素落首位的次数应大致均匀；同时钉死「不修改原数组」与「可复现」。

import { describe, it, expect } from 'vitest'
import { shuffle, shuffleWith } from './shuffle'

describe('shuffle', () => {
  it('不修改原数组', () => {
    const original = [1, 2, 3, 4, 5]
    const out = shuffle(original)
    expect(original).toEqual([1, 2, 3, 4, 5])
    expect(out).toHaveLength(5)
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5])
  })

  it('shuffleWith 给定随机源可复现', () => {
    const rndA = () => 0.42
    const rndB = () => 0.42
    expect(shuffleWith([1, 2, 3, 4, 5], rndA)).toEqual(shuffleWith([1, 2, 3, 4, 5], rndB))
  })

  it('公平性：各元素落首位次数大致均匀（卡方范围）', () => {
    const n = 4
    const trials = 4000
    const first = new Array(n).fill(0)
    for (let t = 0; t < trials; t++) {
      first[shuffle([0, 1, 2, 3])[0]]++
    }
    const expected = trials / n
    // 允许 ±25% 波动：有偏的 sort 洗牌会让首尾元素远超、中间元素远低于此范围
    for (const c of first) {
      expect(Math.abs(c - expected) / expected).toBeLessThan(0.25)
    }
  })
})
