// 单词守卫战出题不变量：词池不空、去重、干扰项≠答案、seed 可复现、答案位置分散。
import { describe, it, expect } from 'vitest'
import { collectLessonWords, buildRound, type WordGuardQuestion } from './wordGuard'

const pool = [
  { en: 'cat', zh: '猫', emoji: '🐱' },
  { en: 'dog', zh: '狗', emoji: '🐶' },
  { en: 'bird', zh: '鸟', emoji: '🐦' },
  { en: 'fish', zh: '鱼', emoji: '🐟' },
  { en: 'apple', zh: '苹果', emoji: '🍎' },
  { en: 'egg', zh: '鸡蛋', emoji: '🥚' },
  { en: 'book', zh: '书', emoji: '📖' },
  { en: 'pen', zh: '钢笔', emoji: '🖊️' },
  { en: 'one', zh: '一', emoji: '1️⃣' },
  { en: 'two', zh: '二', emoji: '2️⃣' },
  { en: 'red', zh: '红色', emoji: '🔴' },
  { en: 'blue', zh: '蓝色', emoji: '🔵' },
  { en: 'big', zh: '大的', emoji: '🐘' },
  { en: 'small', zh: '小的', emoji: '🐜' },
]

describe('collectLessonWords', () => {
  it('无已学课时降级到前两个单元，保证词池足够', () => {
    const words = collectLessonWords({})
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(new Set(words.map((w) => w.en)).size).toBe(words.length)
  })

  it('已学课优先，且按 en 去重', () => {
    const words = collectLessonWords({ hello: [1] })
    expect(words[0].en).toBe('hello')
    expect(new Set(words.map((w) => w.en)).size).toBe(words.length)
  })
})

describe('buildRound', () => {
  const check = (qs: WordGuardQuestion[]) => {
    qs.forEach((q) => {
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.options[q.answer]).toBe(q.en)
      expect(q.zh).toBeTruthy()
      expect(q.emoji).toBeTruthy()
    })
  }

  it('每题 4 个不同选项，正确答案在 answer 位', () => {
    check(buildRound(pool, 1, 10))
  })

  it('seed 可复现', () => {
    expect(buildRound(pool, 42, 10)).toEqual(buildRound(pool, 42, 10))
  })

  it('不同 seed 的答案位置分散，不固定在同一处', () => {
    const positions = new Set(
      Array.from({ length: 20 }, (_, i) => buildRound(pool, i + 1, 10)[0].answer),
    )
    expect(positions.size).toBeGreaterThan(1)
  })

  it('题数不超过词池大小；空词池返回空', () => {
    expect(buildRound(pool, 1, 10)).toHaveLength(10)
    expect(buildRound(pool.slice(0, 3), 1, 10)).toHaveLength(3)
    expect(buildRound([], 1, 10)).toEqual([])
  })

  it('一局内不重复出同一个词', () => {
    const ens = buildRound(pool, 7, 10).map((q) => q.en)
    expect(new Set(ens).size).toBe(ens.length)
  })
})
