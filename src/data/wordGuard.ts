// 单词守卫战：词池构建 + 四选一出题（纯数据，不碰 store / SRS）
// 已学课优先：读 store 的 lessonCompleted（无持久化改动），不足时用前两个单元垫底。
// 只在游戏页 lazy chunk 里 import，不进首屏。

import { getModule, modules, type Word } from './starlight'

export interface WordGuardQuestion {
  en: string
  zh: string
  emoji: string
  /** 4 个英文选项 */
  options: string[]
  /** 正确选项下标 */
  answer: number
}

/** 已学词不足这个数就用前两个单元补足，保证一局 10 题有足够干扰项 */
const MIN_POOL = 12

function hashSeed(seed: number): () => number {
  let x = (seed >>> 0) || 1
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
}

function shuffle<T>(list: T[], seed: number): T[] {
  const rnd = hashSeed(seed)
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 从已学课取词（lessonCompleted: slug -> 课号数组）；不足则降级到前两个单元 */
export function collectLessonWords(lessonCompleted: Record<string, number[]>): Word[] {
  const seen = new Set<string>()
  const out: Word[] = []
  const push = (w: Word) => {
    const k = w.en.toLowerCase()
    if (k && !seen.has(k)) {
      seen.add(k)
      out.push(w)
    }
  }
  Object.entries(lessonCompleted ?? {}).forEach(([slug, ids]) => {
    const mod = getModule(slug)
    if (!mod) return
    ;(ids ?? []).forEach((id) => {
      mod.lessons[id - 1]?.words.forEach(push)
    })
  })
  if (out.length < MIN_POOL) {
    modules.slice(0, 2).forEach((mod) => mod.lessons.forEach((l) => l.words.forEach(push)))
  }
  return out
}

/** 造一局题：seed 可复现；每题 1 个答案 + 3 个干扰项，答案位置随 seed 分散 */
export function buildRound(pool: Word[], seed: number, n = 10): WordGuardQuestion[] {
  if (!pool.length) return []
  const order = shuffle(pool, seed)
  const count = Math.min(n, order.length)
  return Array.from({ length: count }, (_, i) => {
    const word = order[i]
    const others = shuffle(
      pool.filter((w) => w.en.toLowerCase() !== word.en.toLowerCase()),
      seed ^ ((i + 1) * 7919),
    ).slice(0, 3)
    const options = shuffle([word, ...others], seed + (i + 1) * 104729)
    return {
      en: word.en,
      zh: word.zh,
      emoji: word.emoji,
      options: options.map((o) => o.en),
      answer: options.indexOf(word),
    }
  })
}
