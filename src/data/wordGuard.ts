// 单词守卫战：词池构建 + 四种题型出题（纯数据，不碰 store / SRS）
// 题型：认(choice-en) / 听(listen) / 拼(phonics) / 用(frame)，按年级分层混合。
// 词源：预备级 starlight / 三年级英语 eng3a / 已学词 learned，可指定单元。
// 只在游戏页 lazy chunk 里 import，不进首屏。

import { getModule, modules, type Word } from './starlight'
import { eng3aUnits, collectEngUnitWords, getEngUnit, type EngWord } from './eng3a'
import { phonemeSegments } from './phonics'
import { STARLIGHT_FRAMES, framesOfLesson, type SentenceFrame } from './sentenceFrame'
import type { GradeId } from './grades'
import { gradeAtLeast } from './grades'
import { shuffleWith } from '@/utils/shuffle'

export type WordSource = 'starlight' | 'eng3a' | 'learned'

// 出题的确定性扰动量：同一 seed 必得同一局，便于复现与 e2e 断言。
// 三个互质数让「题型选择 / 干扰项 / 选项排序」各自的随机流彼此错开。
const TYPE_SEED_SALT = 0x5eed
const DISTRACTOR_STEP = 7919
const OPTION_STEP = 104729

/** 内部用词：带 3A 例句，供句型题用（对外仍是 Word 的超集） */
interface GuardWord extends Word { sentence?: string; sentenceZh?: string }

/** 按小写 en 去重追加（collectLessonWords / collectSourceWords 共用） */
function dedupPush<T extends { en: string }>(seen: Set<string>, out: T[], w: T): void {
  const k = w.en.toLowerCase()
  if (k && !seen.has(k)) {
    seen.add(k)
    out.push(w)
  }
}

export interface SourceUnit { slug: string; title: string; titleZh: string; emoji: string }

/** 某词源的可选单元清单（'' = 全部，不在此表里） */
export function sourceUnits(source: WordSource): SourceUnit[] {
  if (source === 'eng3a') {
    return eng3aUnits.map((u) => ({
      slug: u.slug, title: u.title, titleZh: u.titleZh, emoji: u.emoji,
    }))
  }
  if (source === 'starlight') {
    return modules.map((m) => ({
      slug: m.slug, title: m.title, titleZh: m.titleZh, emoji: m.emoji,
    }))
  }
  // learned 的单元清单同预备级
  return modules.map((m) => ({
    slug: m.slug, title: m.title, titleZh: m.titleZh, emoji: m.emoji,
  }))
}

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
  /** 拼读题：用音块点选拼接代替键盘输入（孩子不懂键盘） */
  phonicsMode?: 'blocks'
  /** 拼读题：自然拼读切分出的音块（text 拼起来 === en 的字母序列） */
  segments?: { text: string; kind: string; sounds: number }[]
  /** 拼读题：音数（= segments 的 sounds 之和，注意 ≠ 块数） */
  soundCount?: number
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
  return shuffleWith(list, hashSeed(seed))
}

/** 从已学课取词（lessonCompleted: slug -> 课号数组）；不足则降级到前两个单元 */
export function collectLessonWords(lessonCompleted: Record<string, number[]>): Word[] {
  const seen = new Set<string>()
  const out: Word[] = []
  const push = (w: Word) => dedupPush(seen, out, w)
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

/**
 * 按词源 + 单元取词。
 * @param source 词源；@param unit 单元 slug（'' = 全部）
 * @param lessonCompleted 已学课（learned 来源用）
 * @param completedEng3a 已学的 3A 课 slug（learned 来源用，形如 u1-1）
 */
export function collectSourceWords(
  source: WordSource,
  unit: string,
  lessonCompleted: Record<string, number[]> = {},
  completedEng3a: string[] = [],
): GuardWord[] {
  const seen = new Set<string>()
  const out: GuardWord[] = []
  const push = (w: GuardWord) => dedupPush(seen, out, w)
  const asWord = (w: EngWord): GuardWord => ({
    en: w.en, zh: w.zh, emoji: w.emoji ?? '🔤',
    sentence: w.sentence, sentenceZh: w.sentenceZh,
  })

  if (source === 'eng3a') {
    const slugs = unit ? [unit] : eng3aUnits.map((u) => u.slug)
    slugs.forEach((s) => collectEngUnitWords(s).forEach((w) => push(asWord(w))))
    return out
  }

  if (source === 'learned') {
    // 预备级已学课
    Object.entries(lessonCompleted ?? {}).forEach(([slug, ids]) => {
      const mod = getModule(slug)
      if (!mod) return
      ;(ids ?? []).forEach((id) => {
        mod.lessons[id - 1]?.words.forEach(push)
      })
    })
    // 3A 已学课（slug 形如 u1-1 → 单元 u1）
    completedEng3a.forEach((lessonSlug) => {
      const unitSlug = lessonSlug.split('-')[0]
      const u = getEngUnit(unitSlug)
      if (!u) return
      const lesson = u.lessons.find((l) => l.slug === lessonSlug)
      if (lesson) [...(lesson.words ?? []), ...(lesson.moreWords ?? [])].forEach((w) => push(asWord(w)))
    })
    if (unit) {
      // 指定单元时只留该单元的词
      const u = getEngUnit(unit)
      const mod = getModule(unit)
      const allow = new Set<string>()
      if (u) collectEngUnitWords(unit).forEach((w) => allow.add(w.en.toLowerCase()))
      if (mod) mod.lessons.forEach((l) => l.words.forEach((w) => allow.add(w.en.toLowerCase())))
      return out.filter((w) => allow.has(w.en.toLowerCase()))
    }
    if (out.length < MIN_POOL) {
      modules.slice(0, 2).forEach((mod) => mod.lessons.forEach((l) => l.words.forEach(push)))
    }
    return out
  }

  // starlight（默认）：全部或指定单元
  const slugs = unit ? [unit] : modules.map((m) => m.slug)
  slugs.forEach((s) => {
    const mod = getModule(s)
    if (mod) mod.lessons.forEach((l) => l.words.forEach(push))
  })
  return out
}

/** 把 3A 词条例句造成句型框架： sentence 中把该词替换成 ___ */
function eng3aFrames(words: EngWord[], unit: string): SentenceFrame[] {
  const pool = words.length ? words : (unit ? collectEngUnitWords(unit) : [])
  const frames: SentenceFrame[] = []
  for (const w of pool) {
    if (!w.sentence || !w.sentenceZh) continue
    const re = new RegExp(`\\b${w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
    if (!re.test(w.sentence)) continue
    const distractors = pool
      .filter((x) => x.en.toLowerCase() !== w.en.toLowerCase() && x.sentence)
      .slice(0, 3)
      .map((x) => x.en)
    const options = [w.en, ...distractors].slice(0, 4)
    const answer = 0
    frames.push({
      id: `eng3a:${w.en}`,
      pattern: w.sentence.replace(re, '___'),
      blanks: [{ options, answer, zhOptions: [w.sentenceZh, ...distractors.map(() => w.sentenceZh)] }],
      zh: w.sentenceZh,
      unitSlug: unit || 'eng3a',
      lessonId: 0,
    })
  }
  return frames
}

/** 按题型比例挑一个 type（r 为 [0,1) 随机数） */
function pickType(tier: 'low' | 'mid' | 'high', r: number): WgType {
  const mix = TYPE_MIX[tier]
  for (const [type, threshold] of mix) if (r < threshold) return type
  return mix[mix.length - 1][0]
}

/** 取句型框架：eng3a 用例句造，其余用预备级 STARLIGHT_FRAMES */
function framePool(
  source: WordSource,
  unit: string,
  pool: Word[],
  lessonCompleted: Record<string, number[]>,
): SentenceFrame[] {
  if (source === 'eng3a') {
    // 直接从课本取原始 EngWord（含 sentence/sentenceZh），不依赖 pool 是否带例句
    const slugs = unit ? [unit] : eng3aUnits.map((u) => u.slug)
    const engWords = slugs.flatMap((s) => collectEngUnitWords(s))
    return eng3aFrames(engWords, unit)
  }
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
 * @param source 词源；@param unit 单元 slug（eng3a/starlight）
 */
export function buildRound(
  pool: Word[],
  seed: number,
  n = 10,
  grade?: GradeId,
  lessonCompleted?: Record<string, number[]>,
  source: WordSource = 'starlight',
  unit = '',
): WordGuardQuestion[] {
  if (!pool.length) return []
  const order = shuffle(pool, seed)
  const count = Math.min(n, order.length)
  const tier = tierOf(grade)
  const rnd = hashSeed(seed ^ TYPE_SEED_SALT)
  const frames = framePool(source, unit, pool, lessonCompleted ?? {})
  return Array.from({ length: count }, (_, i) => {
    const word = order[i]
    const type = pickType(tier, rnd())
    const others = shuffle(
      pool.filter((w) => w.en.toLowerCase() !== word.en.toLowerCase()),
      seed ^ ((i + 1) * DISTRACTOR_STEP),
    ).slice(0, 3)
    const options = shuffle([word, ...others], seed + (i + 1) * OPTION_STEP)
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

    // 自然拼读：只给"几块积木"，绝不显示字母/分段提示——一旦写出 C·A·T，
    // 孩子照着抄即可，拼读训练彻底失效（对齐听写页「先数音、不给字母」口径）。
    // 提示数必须与槽位数（segments.length）一致，否则孩子数 "9 个音" 却只有 7 格会困惑；
    // 真正的"音数 ≠ 积木数"留给听写页去教，这里教的是"从混池挑块、按序拼词"。
    if (type === 'phonics') {
      const segs = phonemeSegments(word.en)
      const soundCount = segs.reduce((sum, s) => sum + s.sounds, 0)
      return {
        en: word.en, zh: word.zh, emoji: word.emoji,
        options: options.map((o) => o.en), answer, type: 'phonics',
        tip: `🧩 这个词要拼 ${segs.length} 块积木`,
        // 把音块随题目传给 iframe：孩子点选音块拼接，不用键盘。
        // 音素口径以 phonics.ts 为唯一真源，iframe 不移植第二份规则。
        phonicsMode: 'blocks',
        segments: segs.map((s) => ({ text: s.text, kind: s.kind, sounds: s.sounds })),
        soundCount,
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
