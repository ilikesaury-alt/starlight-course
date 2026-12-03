// 单词守卫战：词池构建 + 四种题型出题（纯数据，不碰 store / SRS）
// 题型：认(choice-en) / 听(listen) / 拼(phonics) / 用(frame)，按年级分层混合。
// 已学课优先：读 store 的 lessonCompleted（无持久化改动），不足时用前两个单元垫底。
// 只在游戏页 lazy chunk 里 import，不进首屏。

import { getModule, modules, type Word } from './starlight'
import { phonemeSegments, phonicsHint } from './phonics'
import { STARLIGHT_FRAMES, framesOfLesson, type SentenceFrame } from './sentenceFrame'
import type { GradeId } from './grades'
import { gradeAtLeast } from './grades'

export type WgType = 'choice-en' | 'listen' | 'phonics' | 'frame'

export interface WordGuardQuestion {
  en: string
  zh: string
  emoji: string
  /** 4 个英文选项（frame 题是句型候选词） */
  options: string[]
  /** 正确选项下标 */
  answer: number
  /** 题型，默认 choice-en（向后兼容） */
  type?: WgType
  /** 听音题要读的文本（缺省用 en） */
  speak?: string
  /** 题干提示（phonics=音素提示，frame=整句中文） */
  tip?: string
  /** 句型骨架（frame 题，含 ___） */
  pattern?: string
  /** 答题回流用的中文说明（frame 题=整句中文，缺省用 zh） */
  zhOut?: string
}

/** 已学词不足这个数就用前两个单元补足，保证一局有足够干扰项 */
const MIN_POOL = 12

/** 各年级题型比例（累计阈值，和为 1） */
const TYPE_MIX: Record<'low' | 'mid' | 'high', [WgType, number][]> = {
  low: [['choice-en', 0.6], ['listen', 0.9], ['phonics', 1]],
  mid: [['choice-en', 0.4], ['phonics', 0.7], ['listen', 0.9], ['frame', 1]],
  high: [['phonics', 0.3], ['frame', 0.6], ['listen', 0.8], ['choice-en', 1]],
}

function tierOf(grade?: GradeId): 'low' | 'mid' | 'high' {
  if (!grade) return 'mid'
  if (!gradeAtLeast(grade, 'g3')) return 'low'
  if (gradeAtLeast(grade, 'g5')) return 'high'
  return 'mid'
}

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

/** 按题型比例挑一个 type（r 为 [0,1) 随机数） */
function pickType(tier: 'low' | 'mid' | 'high', r: number): WgType {
  const mix = TYPE_MIX[tier]
  for (const [type, threshold] of mix) if (r < threshold) return type
  return mix[mix.length - 1][0]
}

/** 取已学课对应的句型框架；没有则退回到全部 98 个里随机 */
function framePool(lessonCompleted: Record<string, number[]>): SentenceFrame[] {
  const seen = new Set<string>()
  const frames: SentenceFrame[] = []
  Object.entries(lessonCompleted ?? {}).forEach(([slug, ids]) => {
    ;(ids ?? []).forEach((id) => {
      framesOfLesson(slug, id).forEach((f) => {
        if (!seen.has(f.id)) { seen.add(f.id); frames.push(f) }
      })
    })
  })
  return frames.length ? frames : STARLIGHT_FRAMES
}

/**
 * 造一局题：seed 可复现；题型按年级比例混合；每题 1 答案 + 3 干扰项，答案位置随 seed 分散。
 * @param grade 年级，决定题型比例（pre/g1/g2 偏认听，g5/g6 偏拼用）
 */
export function buildRound(pool: Word[], seed: number, n = 10, grade?: GradeId, lessonCompleted?: Record<string, number[]>): WordGuardQuestion[] {
  if (!pool.length) return []
  const order = shuffle(pool, seed)
  const count = Math.min(n, order.length)
  const tier = tierOf(grade)
  const rnd = hashSeed(seed ^ 0x5eed)
  const frames = framePool(lessonCompleted ?? {})
  return Array.from({ length: count }, (_, i) => {
    const word = order[i]
    const type = pickType(tier, rnd())
    const others = shuffle(
      pool.filter((w) => w.en.toLowerCase() !== word.en.toLowerCase()),
      seed ^ ((i + 1) * 7919),
    ).slice(0, 3)
    const options = shuffle([word, ...others], seed + (i + 1) * 104729)
    const answer = options.indexOf(word)

    // 句型填空：用框架的 options 作候选，整句中文作提示
    if (type === 'frame' && frames.length) {
      const f = frames[Math.floor(rnd() * frames.length) % frames.length]
      const b = f.blanks[0]
      if (b) {
        const fOptions = shuffle(b.options.slice(), seed + i * 131)
        const fAnswer = fOptions.indexOf(b.options[b.answer])
        const zhOut = b.zhOptions[b.answer] ?? f.zh
        return {
          en: b.options[b.answer], zh: zhOut, emoji: '📝',
          options: fOptions, answer: fAnswer, type: 'frame',
          pattern: f.pattern, tip: zhOut, zhOut,
        }
      }
    }

    // 自然拼读：音数（sounds 求和）+ 分段提示
    if (type === 'phonics') {
      const segs = phonemeSegments(word.en)
      const soundCount = segs.reduce((sum, s) => sum + s.sounds, 0)
      const hint = phonicsHint(word.en) || word.en.toUpperCase()
      return {
        en: word.en, zh: word.zh, emoji: word.emoji,
        options: options.map((o) => o.en), answer, type: 'phonics',
        tip: `👂 ${soundCount} 个音：${hint}`,
      }
    }

    // 听音辨词：带 speak 触发发音
    if (type === 'listen') {
      return {
        en: word.en, zh: word.zh, emoji: word.emoji,
        options: options.map((o) => o.en), answer, type: 'listen', speak: word.en,
      }
    }

    // 认读（默认）
    return {
      en: word.en, zh: word.zh, emoji: word.emoji,
      options: options.map((o) => o.en), answer, type: 'choice-en',
    }
  })
}
