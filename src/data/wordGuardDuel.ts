// 单词守卫战 · 双人对战引擎（纯函数，可单测）
// 对标 pvz-edu：同屏分区，每轮双方同题竞速；先答对者召唤己方单位并获得优势，
// 连击升级兵种，一方基地血量归零则另一方胜。与单人塔防解耦。

import { buildRound, type WordGuardQuestion } from './wordGuard'
import type { Word } from './starlight'

export const DUEL_BASE_HP = 5
export const DUEL_ROUND_GAP = 7
export const ADVANTAGE_MS = 10000
export const LOCK_MS = 3000

export type Side = 'plant' | 'zombie'
export type UnitType = 'peashooter' | 'repeater' | 'gatlingpea' | 'normal' | 'cone' | 'bucket'

export interface Unit {
  id: number
  side: Side
  type: UnitType
  lane: number
  power: number
}
export interface DuelAnswer {
  side: Side
  correct: boolean
  ms: number
  en: string
  zh: string
}
export interface DuelState {
  status: 'playing' | 'done'
  round: number
  question: WordGuardQuestion | null
  /** 本轮是否已有人答对（先答对者锁定对方） */
  answeredBy: Side | null
  answeredAt: number
  lockUntil: number
  advantageUntil: number
  units: Unit[]
  hp: Record<Side, number>
  streak: Record<Side, number>
  correct: Record<Side, number>
  attempts: Record<Side, number>
  totalMs: Record<Side, number>
  winner: Side | null
  seq: number
  questions: WordGuardQuestion[]
  qIdx: number
  words: Word[]
  seed: number
  /** 测试用：压缩轮间隔 */
  roundGap: number
}

export function createDuel(words: Word[], seed: number, fast = false): DuelState {
  return {
    status: 'playing', round: 0, question: null, answeredBy: null,
    answeredAt: 0, lockUntil: 0, advantageUntil: 0,
    units: [], hp: { plant: DUEL_BASE_HP, zombie: DUEL_BASE_HP },
    streak: { plant: 0, zombie: 0 }, correct: { plant: 0, zombie: 0 },
    attempts: { plant: 0, zombie: 0 }, totalMs: { plant: 0, zombie: 0 },
    winner: null, seq: 1,
    questions: buildRound(words, seed, 40), qIdx: 0, words, seed,
    // 测试模式给足观察时间（真实模式 7s）；e2e 点完选项后要能看到对方锁定态
    roundGap: fast ? 10 : DUEL_ROUND_GAP,
  }
}

/** 开新一轮：同题竞速 */
export function nextRound(d: DuelState): DuelState {
  const q = d.questions[d.qIdx] ?? buildRound(d.words, d.seed + d.qIdx + 1, 40)[0]
  return {
    ...d,
    round: d.round + 1,
    question: q ?? null,
    qIdx: d.qIdx + 1,
    answeredBy: null,
    answeredAt: 0,
    lockUntil: 0,
  }
}

/** 先答对者召唤的兵种：随连击升级 */
function unitFor(side: Side, streak: number): UnitType {
  if (side === 'plant') return streak >= 4 ? 'gatlingpea' : streak >= 2 ? 'repeater' : 'peashooter'
  return streak >= 5 ? 'bucket' : streak >= 3 ? 'cone' : 'normal'
}

/**
 * 一方作答。返回新状态。
 * 规则：先答对者获得 10s 优势、对方锁定 3s；答错只记失利不断连击（避免给错方优势）。
 * 一次轮次里只有第一个答对者能召唤单位（后答者不再改变战局）。
 */
export function answerDuel(d: DuelState, side: Side, correct: boolean, ms: number, now: number): DuelState {
  if (d.status !== 'playing' || !d.question || d.answeredBy !== null) return d
  if (now < d.lockUntil && d.answeredBy !== side) return d
  const attempts = { ...d.attempts, [side]: d.attempts[side] + 1 }
  const totalMs = { ...d.totalMs, [side]: d.totalMs[side] + ms }
  if (!correct) {
    // 答错：不给优势，但记录这次尝试
    return { ...d, attempts, totalMs }
  }
  const correctCount = { ...d.correct, [side]: d.correct[side] + 1 }
  const streak = { ...d.streak, [side]: d.streak[side] + 1 }
  const unit: Unit = {
    id: d.seq, side, type: unitFor(side, streak[side]),
    lane: (d.seq - 1) % 3, power: now < d.advantageUntil ? 1.3 : 1,
  }
  // 己方单位推对方基地 1 血（优势期 2 血）
  const dmg = now < d.advantageUntil ? 2 : 1
  const hp = { ...d.hp, [side === 'plant' ? 'zombie' : 'plant']: Math.max(0, d.hp[side === 'plant' ? 'zombie' : 'plant'] - dmg) }
  const winner: Side | null = hp.plant <= 0 ? 'zombie' : hp.zombie <= 0 ? 'plant' : null
  return {
    ...d,
    attempts, totalMs, correct: correctCount, streak,
    units: [...d.units, unit],
    hp, winner,
    status: winner ? 'done' : 'playing',
    answeredBy: side,
    answeredAt: now,
    lockUntil: now + LOCK_MS,
    advantageUntil: now + ADVANTAGE_MS,
    seq: d.seq + 1,
  }
}

/** 某方是否处于被锁定（不能抢答） */
export function isLocked(d: DuelState, side: Side, now: number): boolean {
  return d.answeredBy === other(side) && now < d.lockUntil
}

export function other(side: Side): Side {
  return side === 'plant' ? 'zombie' : 'plant'
}
