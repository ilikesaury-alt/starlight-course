// 单词守卫战出题不变量：词池、四种题型、音数提示、句型中文、年级分层、seed 可复现。
import { describe, it, expect } from 'vitest'
import {
  collectLessonWords, collectSourceWords, sourceUnits, buildRound, type WordGuardQuestion,
} from './wordGuard'
import { phonemeSegments } from './phonics'

const pool = [
  { en: 'cat', zh: '猫', emoji: '🐱' }, { en: 'dog', zh: '狗', emoji: '🐶' },
  { en: 'bird', zh: '鸟', emoji: '🐦' }, { en: 'fish', zh: '鱼', emoji: '🐟' },
  { en: 'apple', zh: '苹果', emoji: '🍎' }, { en: 'egg', zh: '鸡蛋', emoji: '🥚' },
  { en: 'book', zh: '书', emoji: '📖' }, { en: 'pen', zh: '钢笔', emoji: '🖊️' },
  { en: 'one', zh: '一', emoji: '1️⃣' }, { en: 'two', zh: '二', emoji: '2️⃣' },
  { en: 'red', zh: '红色', emoji: '🔴' }, { en: 'blue', zh: '蓝色', emoji: '🔵' },
  { en: 'big', zh: '大的', emoji: '🐘' }, { en: 'small', zh: '小的', emoji: '🐜' },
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

describe('buildRound · 基础契约', () => {
  const check = (qs: WordGuardQuestion[]) => {
    qs.forEach((q) => {
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.options[q.answer]).toBe(q.en)
      expect(q.zh).toBeTruthy()
      expect(q.emoji).toBeTruthy()
      expect(q.type).toBeTruthy()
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

  it('一局内不重复出同一个词（非句型题）', () => {
    const ens = buildRound(pool, 7, 10).filter((q) => q.type !== 'frame').map((q) => q.en)
    expect(new Set(ens).size).toBe(ens.length)
  })
})

describe('buildRound · 四种题型', () => {
  it('低年级偏认读与听音，无句型题', () => {
    const qs = buildRound(pool, 3, 40, 'g1')
    const types = new Set(qs.map((q) => q.type))
    expect(types.has('frame')).toBe(false)
    expect(types.has('choice-en')).toBe(true)
    expect(types.has('listen')).toBe(true)
  })

  it('高年级出现句型与拼读题', () => {
    const qs = buildRound(pool, 5, 40, 'g6')
    const types = new Set(qs.map((q) => q.type))
    expect(types.has('phonics')).toBe(true)
    expect(types.has('frame')).toBe(true)
  })

  it('听音题带 speak 字段', () => {
    const listen = buildRound(pool, 8, 40, 'g1').find((q) => q.type === 'listen')
    expect(listen).toBeDefined()
    expect(listen!.speak).toBe(listen!.en)
  })

  it('自然拼读题只给音数，绝不泄露答案字母（防止照抄）', () => {
    const qs = buildRound([{ en: 'cake', zh: '蛋糕', emoji: '🍰' }, ...pool], 11, 40, 'g6')
    const cake = qs.find((q) => q.type === 'phonics' && q.en === 'cake')
    if (cake) {
      const soundCount = phonemeSegments('cake').reduce((n, s) => n + s.sounds, 0)
      expect(soundCount).toBe(3) // cake 是 3 个音，不是 4 个字母
      // 提示只说积木数（=segments.length），且与槽位数一致；绝不泄露字母
      const blocks = phonemeSegments('cake').length
      expect(cake.tip).toContain(`${blocks} 块积木`)
      // 关键：tip 不能出现 C·A·T 这类分段字母，否则孩子照抄即可，拼读训练失效
      expect(cake.tip).not.toContain('·')
      expect(cake.tip!.toUpperCase()).not.toContain('CAKE')
    }
  })

  it('拼读题带音块字段：segments 拼回原词、soundCount 等于 sounds 之和', () => {
    // 出题按 seed 随机，扫几个 seed 一定找得到 phonics 题
    let phonics: ReturnType<typeof buildRound>[number] | undefined
    for (let seed = 1; seed <= 20 && !phonics; seed++) {
      phonics = buildRound(pool, seed, 40, 'g6').find((q) => q.type === 'phonics')
    }
    expect(phonics, '应能找到至少一道拼读题').toBeTruthy()
    expect(phonics!.phonicsMode).toBe('blocks')
    expect(phonics!.segments!.length).toBeGreaterThan(0)
    // 音块 text 拼起来必须 === 原词（低年级拼写判定依赖这个不变量）
    expect(phonics!.segments!.map((s) => s.text).join('')).toBe(phonics!.en)
    expect(phonics!.soundCount).toBe(phonics!.segments!.reduce((n, s) => n + s.sounds, 0))
    for (const s of phonics!.segments!) {
      expect(typeof s.kind).toBe('string') // iframe 按 kind 配色
    }
  })

  it('句型题带 pattern 与整句中文提示', () => {
    const qs = buildRound(pool, 21, 40, 'g6')
    const frames = qs.filter((q) => q.type === 'frame')
    expect(frames.length).toBeGreaterThan(0)
    frames.forEach((q) => {
      expect(q.pattern).toContain('___')
      expect(q.tip).toBeTruthy()
      expect(q.zhOut).toBe(q.tip)
    })
  })
})

describe('词源：三年级英语 3A', () => {
  it('3A 有 7 个单元，单元取词非空且 emoji 缺省补 🔤', () => {
    const units = sourceUnits('eng3a')
    expect(units).toHaveLength(7)
    expect(units.map((u) => u.slug)).toEqual(['w0', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6'])
    const w1 = collectSourceWords('eng3a', 'u1')
    expect(w1.length).toBeGreaterThan(0)
    w1.forEach((w) => expect(w.emoji).toBeTruthy())
  })

  it('指定单元只取该单元的词', () => {
    const all = collectSourceWords('eng3a', '')
    const u1 = collectSourceWords('eng3a', 'u1')
    expect(u1.length).toBeLessThan(all.length)
    const u1ens = new Set(collectSourceWords('eng3a', 'u1').map((w) => w.en))
    u1.forEach((w) => expect(u1ens.has(w.en)).toBe(true))
  })

  it('预备级词源按单元取词', () => {
    const units = sourceUnits('starlight')
    expect(units.length).toBeGreaterThanOrEqual(12)
    const hello = collectSourceWords('starlight', 'hello')
    expect(hello.length).toBeGreaterThan(0)
    expect(hello[0].en).toBe('hello')
  })

  it('3A 句型题来自例句，pattern 含 ___、中文对齐', () => {
    const pool = collectSourceWords('eng3a', 'u1')
    const qs = buildRound(pool, 9, 40, 'g6', {}, 'eng3a', 'u1')
    const frames = qs.filter((q) => q.type === 'frame')
    expect(frames.length).toBeGreaterThan(0)
    frames.forEach((q) => {
      expect(q.pattern).toContain('___')
      expect(q.zhOut).toBe(q.tip)
      expect(q.tip).toBeTruthy()
    })
  })

  it('3A 出题保持四选一契约', () => {
    const pool = collectSourceWords('eng3a', 'u1')
    const qs = buildRound(pool, 3, 20, 'g3', {}, 'eng3a', 'u1')
    qs.forEach((q) => {
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.options[q.answer]).toBe(q.en)
    })
  })
})
