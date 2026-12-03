// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import {
  parseBank, writeCustomBank, readCustomBank, clearCustomBank, mergedPool, WG_BANK_KEY,
} from './wordGuardBank'
import type { Word } from './starlight'

describe('题库解析', () => {
  it('合法数组解析成功，字段截断', () => {
    const r = parseBank(JSON.stringify([{ en: 'cat', zh: '猫', emoji: '🐱' }]))
    expect(r.ok).toBe(true)
    expect(r.words![0]).toEqual({ en: 'cat', zh: '猫', emoji: '🐱' })
  })

  it('接受没有 emoji 的词条', () => {
    const r = parseBank('[{"en":"dog","zh":"狗"}]')
    expect(r.ok).toBe(true)
    expect(r.words![0].emoji).toBeUndefined()
  })

  it('拒绝坏 JSON / 非数组 / 空数组', () => {
    expect(parseBank('bad').ok).toBe(false)
    expect(parseBank('{}').ok).toBe(false)
    expect(parseBank('[]').ok).toBe(false)
  })

  it('拒绝缺字段的词条', () => {
    expect(parseBank('[{"en":"cat"}]').error).toContain('中文')
    expect(parseBank('[{"zh":"猫"}]').error).toContain('英文')
    expect(parseBank('[null]').ok).toBe(false)
  })
})

describe('自定义题库读写与混合', () => {
  beforeEach(() => {
    localStorage.clear()
    clearCustomBank()
  })

  it('写入去重（按小写 en）、可读可清', () => {
    writeCustomBank([{ en: 'Cat', zh: '猫' }, { en: 'cat', zh: '猫2' }])
    expect(readCustomBank()).toHaveLength(1)
    expect(readCustomBank()[0].zh).toBe('猫')
    clearCustomBank()
    expect(readCustomBank()).toHaveLength(0)
  })

  it('坏数据回退空数组', () => {
    localStorage.setItem(WG_BANK_KEY, '{bad')
    expect(readCustomBank()).toEqual([])
  })

  it('合并词库：自定义优先，按 en 去重', () => {
    const builtin: Word[] = [
      { en: 'cat', zh: '猫', emoji: '🐱' },
      { en: 'dog', zh: '狗', emoji: '🐶' },
    ]
    const merged = mergedPool(builtin, [{ en: 'cat', zh: '猫咪' }, { en: 'bird', zh: '鸟', emoji: '🐦' }])
    expect(merged).toHaveLength(3)
    expect(merged.find((w) => w.en === 'cat')!.zh).toBe('猫咪')
    expect(merged.find((w) => w.en === 'bird')!.emoji).toBe('🐦')
  })
})
