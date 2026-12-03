// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import {
  WG_STATS_KEY, recordWgAnswer, readWgStats, clearWgStats,
  summarizeStats, getWgStatsSnapshot,
} from './wordGuardStats'

const a = (en: string, correct: boolean, ms: number, at: number) => ({
  en, zh: en === 'cat' ? '猫' : '狗', correct, ms, mode: 'solo' as const, at,
})

describe('学习统计', () => {
  beforeEach(() => {
    localStorage.clear()
    clearWgStats()
  })

  it('记录后可读、可清空', () => {
    recordWgAnswer(a('cat', true, 800, 1))
    expect(readWgStats()).toHaveLength(1)
    expect(readWgStats()[0].en).toBe('cat')
    clearWgStats()
    expect(readWgStats()).toHaveLength(0)
  })

  it('稳定快照：同一引用，写入后换引用', () => {
    const s1 = getWgStatsSnapshot()
    expect(getWgStatsSnapshot()).toBe(s1)
    recordWgAnswer(a('cat', true, 500, 2))
    expect(getWgStatsSnapshot()).not.toBe(s1)
  })

  it('坏数据不崩，回退空数组', () => {
    localStorage.setItem(WG_STATS_KEY, '{bad json')
    expect(readWgStats()).toEqual([])
  })

  it('聚合：正确率/平均用时/薄弱点标记', () => {
    const list = [
      a('cat', true, 1000, 1), a('cat', false, 2000, 2), a('cat', false, 3000, 3),
      a('dog', true, 500, 4), a('dog', true, 500, 5),
    ]
    const s = summarizeStats(list)
    expect(s.total).toBe(5)
    expect(s.correct).toBe(3)
    expect(s.rate).toBeCloseTo(0.6)
    const cat = s.words.find((w) => w.en === 'cat')!
    expect(cat.total).toBe(3)
    expect(cat.avgMs).toBe(2000)
    expect(cat.weak).toBe(true) // 1/3 < 70%
    const dog = s.words.find((w) => w.en === 'dog')!
    expect(dog.weak).toBe(false)
  })

  it('空数据不崩', () => {
    const s = summarizeStats([])
    expect(s.total).toBe(0)
    expect(s.rate).toBe(0)
    expect(s.words).toEqual([])
  })
})
