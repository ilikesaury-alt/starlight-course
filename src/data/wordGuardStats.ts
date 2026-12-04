// 单词守卫战 · 学习统计（独立 localStorage，不进 store / 不升版本号）
// 照 mathWrong.ts 模式：稳定快照 + 同页广播 + storage 事件 + 条数上限。
// 只服务家长模式的学习统计面板。

import { STORAGE_KEYS } from '@/utils/storageKeys'

export const WG_STATS_KEY = STORAGE_KEYS.wordGuardStats.key
export const WG_STATS_LIMIT = 500

export interface WgAnswer {
  en: string
  zh: string
  correct: boolean
  /** 答题用时（ms） */
  ms: number
  /** 模式：solo / duel */
  mode: 'solo' | 'duel'
  at: number
}

export function readWgStats(): WgAnswer[] {
  try {
    const raw = localStorage.getItem(WG_STATS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as WgAnswer[]) : []
  } catch {
    return []
  }
}

const listeners = new Set<() => void>()
let snapshot: WgAnswer[] | null = null

function snapshotRef(): WgAnswer[] {
  if (snapshot === null) snapshot = readWgStats()
  return snapshot
}

/** useSyncExternalStore 的稳定快照（每次现读会 new 数组 → 无限重渲染） */
export function getWgStatsSnapshot(): WgAnswer[] {
  return snapshotRef()
}

function write(next: WgAnswer[]): void {
  const clipped = next.slice().sort((a, b) => b.at - a.at).slice(0, WG_STATS_LIMIT)
  snapshot = clipped
  try { localStorage.setItem(WG_STATS_KEY, JSON.stringify(clipped)) } catch { /* 内存仍有 */ }
  listeners.forEach((fn) => fn())
}

export function recordWgAnswer(a: WgAnswer): void {
  write([...readWgStats(), a])
}

export function clearWgStats(): void {
  write([])
}

/** 整体替换统计（备份恢复用）：走私有 write，保证 snapshot 与订阅者同步刷新。 */
export function replaceWgStats(list: WgAnswer[]): void {
  write(Array.isArray(list) ? list : [])
}

export function subscribeWgStats(onChange: () => void): () => void {
  listeners.add(onChange)
  const onStorage = (e: StorageEvent) => {
    if (e.key === WG_STATS_KEY) {
      snapshot = null
      onChange()
    }
  }
  try { window.addEventListener('storage', onStorage) } catch { /* 无 window */ }
  return () => {
    listeners.delete(onChange)
    try { window.removeEventListener('storage', onStorage) } catch { /* 无 window */ }
  }
}

export interface WordStat {
  en: string
  zh: string
  total: number
  correct: number
  avgMs: number
  /** ≥3 次且正确率 <70% */
  weak: boolean
}

/** 聚合统计：按单词汇总正确率与平均用时，标薄弱点 */
export function summarizeStats(list: WgAnswer[]): {
  total: number
  correct: number
  rate: number
  words: WordStat[]
} {
  const total = list.length
  const correct = list.filter((a) => a.correct).length
  const byWord = new Map<string, WgAnswer[]>()
  list.forEach((a) => {
    const arr = byWord.get(a.en) ?? []
    arr.push(a)
    byWord.set(a.en, arr)
  })
  const words: WordStat[] = Array.from(byWord.entries()).map(([en, arr]) => {
    const c = arr.filter((a) => a.correct).length
    const rate = c / arr.length
    return {
      en,
      zh: arr[arr.length - 1].zh,
      total: arr.length,
      correct: c,
      avgMs: Math.round(arr.reduce((s, a) => s + a.ms, 0) / arr.length),
      weak: arr.length >= 3 && rate < 0.7,
    }
  }).sort((a, b) => (a.correct / a.total) - (b.correct / b.total) || b.total - a.total)
  return { total, correct, rate: total ? correct / total : 0, words }
}
