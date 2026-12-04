// 单词守卫战 · 自定义题库（独立 localStorage，不进 store / 不升版本号）
// 内置词库来自主课程词表；家长可导入自定义 en/zh 词条，与内置混合出题。
// 结果类型避开判别联合（strict:false 无法按 ok 收窄），用「可选字段 + ok 布尔」。

import type { Word } from './starlight'
import { STORAGE_KEYS } from '@/utils/storageKeys'

export const WG_BANK_KEY = STORAGE_KEYS.wordGuardBank.key
export const WG_BANK_LIMIT = 300

export interface BankWord {
  en: string
  zh: string
  emoji?: string
}

export function readCustomBank(): BankWord[] {
  try {
    const raw = localStorage.getItem(WG_BANK_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as BankWord[]) : []
  } catch {
    return []
  }
}

export interface BankResult {
  ok: boolean
  words?: BankWord[]
  error?: string
}

/** 解析家长粘贴/导入的 JSON：接受 [{en, zh, emoji?}] 数组 */
export function parseBank(text: string): BankResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: '不是合法的 JSON' }
  }
  if (!Array.isArray(parsed)) return { ok: false, error: '题库要是一个数组' }
  const out: BankWord[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object') return { ok: false, error: '有词条格式不对' }
    const w = item as Record<string, unknown>
    if (typeof w.en !== 'string' || !w.en.trim()) return { ok: false, error: '有词条缺少英文 en' }
    if (typeof w.zh !== 'string' || !w.zh.trim()) return { ok: false, error: `「${w.en}」缺少中文 zh` }
    out.push({
      en: w.en.trim().slice(0, 40),
      zh: w.zh.trim().slice(0, 40),
      emoji: typeof w.emoji === 'string' ? w.emoji.slice(0, 8) : undefined,
    })
  }
  if (!out.length) return { ok: false, error: '题库是空的' }
  return { ok: true, words: out.slice(0, WG_BANK_LIMIT) }
}

/** 写入自定义题库（覆盖式，先去重） */
export function writeCustomBank(words: BankWord[]): void {
  const seen = new Set<string>()
  const unique = words.filter((w) => {
    const k = w.en.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  }).slice(0, WG_BANK_LIMIT)
  try { localStorage.setItem(WG_BANK_KEY, JSON.stringify(unique)) } catch { /* 内存不存 */ }
}

export function clearCustomBank(): void {
  try { localStorage.removeItem(WG_BANK_KEY) } catch { /* 无窗 */ }
}

/** 合并内置与自定义词库，按 en 去重（自定义优先） */
export function mergedPool(builtin: Word[], custom: BankWord[]): Word[] {
  const map = new Map<string, Word>()
  builtin.forEach((w) => map.set(w.en.toLowerCase(), w))
  custom.forEach((w) => map.set(w.en.toLowerCase(), {
    en: w.en, zh: w.zh, emoji: w.emoji ?? '🔤',
  }))
  return Array.from(map.values())
}
