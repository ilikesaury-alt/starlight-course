// 单词守卫战 · 纯游戏引擎（无 React 依赖，可单测）
// 真·实时塔防：敌人推进 / 植物自动射击 / 子弹碰撞 / 冰减速 / 坚果阻挡 /
// 阳光收集 / 波次调度 / 胜负判定。tickWorld 纯函数返回新世界，不 mutate 输入。
// 所有数值集中在常量区，手感不对只改这里。

import { buildRound, type WordGuardQuestion } from './wordGuard'
import type { Word } from './starlight'

export const ROWS = 3
export const COLS = 7
export const LIVES = 3
export const START_SUN = 100
export const SUN_INTERVAL = 7
export const SUN_VALUE = 25
export const SUN_TTL = 11
export const WAVE_GAP = 3
export const SPAWN_GAP = 1.1
export const BULLET_SPEED = 4.5
export const ICE_SLOW = 3

export const PLANTS = {
  pea: { cost: 50, hp: 6, interval: 1.4, damage: 2, emoji: '🌱', label: '豌豆守卫' },
  wallnut: { cost: 25, hp: 20, interval: 0, damage: 0, emoji: '🌰', label: '坚果墙' },
  ice: { cost: 75, hp: 6, interval: 2, damage: 1, emoji: '❄️', label: '冰豆守卫' },
} as const
export type PlantType = keyof typeof PLANTS

export const ENEMIES = {
  normal: { hp: 3, speed: 0.12, emoji: '👾', label: '普通怪' },
  runner: { hp: 2, speed: 0.25, emoji: '🏃', label: '快跑怪' },
  bucket: { hp: 8, speed: 0.08, emoji: '🪣', label: '铁桶怪' },
} as const
export type EnemyType = keyof typeof ENEMIES

export interface Plant {
  id: number
  type: PlantType
  row: number
  col: number
  x: number
  hp: number
  maxHp: number
  cooldown: number
}
export interface Enemy {
  id: number
  type: EnemyType
  row: number
  x: number
  hp: number
  maxHp: number
  slowUntil: number
}
export interface Bullet {
  id: number
  row: number
  x: number
  damage: number
  ice: boolean
}
export interface Sun {
  id: number
  row: number
  x: number
  ttl: number
}
interface Spawn {
  type: EnemyType
  row: number
  at: number
  wave: number
}

export type WorldStatus = 'playing' | 'won' | 'lost'

export interface World {
  time: number
  status: WorldStatus
  wave: number
  lives: number
  sun: number
  kills: number
  seq: number
  speedScale: number
  enemies: Enemy[]
  plants: Plant[]
  bullets: Bullet[]
  suns: Sun[]
  spawnQueue: Spawn[]
  sunTimer: number
  questions: WordGuardQuestion[]
  questionIdx: number
  words: Word[]
  seed: number
  /** winTest 模式的延迟结算时间（秒）；普通模式为 0 */
  winDelay: number
}

interface WorldOptions {
  /** 测试用：加速游戏（敌人速度 ×12、波次时间压缩） */
  fast?: boolean
  /** 测试用：跳过全部波次，延迟结算（给 e2e 留出答题时间） */
  winTest?: boolean
}

const WAVES: EnemyType[][] = [
  ['normal', 'normal', 'normal'],
  ['normal', 'runner', 'normal', 'runner'],
  ['normal', 'normal', 'bucket', 'runner', 'normal'],
  ['runner', 'normal', 'bucket', 'normal', 'runner', 'normal'],
  ['normal', 'bucket', 'runner', 'normal', 'bucket', 'runner', 'normal', 'bucket'],
]

export function createWorld(words: Word[], seed: number, opts: WorldOptions = {}): World {
  const fast = opts.fast ? 12 : 1
  const spawnQueue: Spawn[] = []
  if (!opts.winTest) {
    let at = 2
    WAVES.forEach((wave, wi) => {
      wave.forEach((type, i) => {
        spawnQueue.push({ type, row: i % ROWS, at, wave: wi + 1 })
        at += SPAWN_GAP
      })
      at += WAVE_GAP
    })
    if (fast !== 1) spawnQueue.forEach((s) => (s.at = s.at / fast))
  }
  return {
    time: 0,
    status: 'playing',
    wave: 1,
    lives: LIVES,
    sun: START_SUN,
    kills: 0,
    seq: 1,
    speedScale: fast,
    enemies: [],
    plants: [],
    bullets: [],
    suns: [],
    spawnQueue,
    sunTimer: SUN_INTERVAL / (fast === 1 ? 1 : 2),
    questions: buildRound(words, seed, 40),
    questionIdx: 0,
    words,
    seed,
    winDelay: opts.winTest ? 5 : 0,
  }
}

/** 当前第几波：看下一个待出生敌人，全部出生后显示最后一波 */
export function waveOf(w: World): number {
  const next = w.spawnQueue.find((s) => s.at > w.time)
  return next ? next.wave : WAVES.length
}

/** 能否种某植物（阳光够） */
export function canPlant(w: World, type: PlantType): boolean {
  return w.status === 'playing' && w.sun >= PLANTS[type].cost
}

/** 种下植物：扣阳光、放到格子中心。调用前请先 canPlant */
export function addPlant(w: World, type: PlantType, row: number, col: number): World {
  if (!canPlant(w, type)) return w
  const id = w.seq
  const spec = PLANTS[type]
  const plant: Plant = {
    id,
    type,
    row,
    col,
    x: col + 0.5,
    hp: spec.hp,
    maxHp: spec.hp,
    cooldown: spec.interval,
  }
  return { ...w, sun: w.sun - spec.cost, seq: id + 1, plants: [...w.plants, plant] }
}

/** 收集阳光（按 id，只加一次——收集后该阳光被移除） */
export function collectSun(w: World, id: number): World {
  const sun = w.suns.find((s) => s.id === id)
  if (!sun) return w
  return { ...w, sun: w.sun + SUN_VALUE, suns: w.suns.filter((s) => s.id !== id) }
}

/** 消费一道题（题用完则换 seed 重新生成一批） */
export function consumeQuestion(w: World): { world: World; question: WordGuardQuestion | null } {
  const q = w.questions[w.questionIdx]
  if (q) return { world: { ...w, questionIdx: w.questionIdx + 1 }, question: q }
  const questions = buildRound(w.words, w.seed + w.questionIdx + 1, 40)
  // questionIdx=1：questions[0] 本帧已消费，下次从 [1] 继续，避免重复
  return {
    world: { ...w, questions, questionIdx: 1 },
    question: questions[0] ?? null,
  }
}

/** 推进一帧：dt 秒。纯函数，返回新世界 */
export function tickWorld(w: World, dt: number): World {
  if (w.status !== 'playing') return w
  const delta = Math.min(Math.max(dt, 0), 0.05)
  const now = w.time + delta
  let seq = w.seq
  let lives = w.lives
  let kills = w.kills

  // 1) 到点出生
  const enemies: Enemy[] = w.enemies.map((e) => ({ ...e }))
  const pending: Spawn[] = []
  for (const s of w.spawnQueue) {
    if (s.at <= now) {
      const spec = ENEMIES[s.type]
      enemies.push({
        id: seq++,
        type: s.type,
        row: s.row,
        x: COLS + 0.2,
        hp: spec.hp,
        maxHp: spec.hp,
        slowUntil: 0,
      })
    } else {
      pending.push(s)
    }
  }

  // 2) 植物冷却与射击（本帧内改私有克隆，不影响输入）
  const plants = w.plants.map((p) => ({ ...p }))
  const bullets = w.bullets.slice()
  for (const p of plants) {
    const spec = PLANTS[p.type]
    if (!spec.damage) continue
    p.cooldown -= delta
    if (p.cooldown > 0) continue
    const target = enemies
      .filter((e) => e.hp > 0 && e.row === p.row && e.x > p.x)
      .sort((a, b) => a.x - b.x)[0]
    if (!target) {
      p.cooldown = 0
      continue
    }
    bullets.push({
      id: seq++,
      row: p.row,
      x: p.x + 0.3,
      damage: spec.damage,
      ice: p.type === 'ice',
    })
    p.cooldown = spec.interval
  }

  // 3) 子弹飞行 + 碰撞
  const liveBullets: Bullet[] = []
  for (const b of bullets) {
    const nx = b.x + BULLET_SPEED * delta
    const hit = enemies.find(
      (e) => e.hp > 0 && e.row === b.row && e.x <= nx + 0.15 && e.x >= b.x - 0.15,
    )
    if (hit) {
      hit.hp -= b.damage
      if (b.ice) hit.slowUntil = now + ICE_SLOW
      continue
    }
    if (nx < COLS + 0.6) liveBullets.push({ ...b, x: nx })
  }

  // 4) 敌人移动 / 啃咬 / 到终点
  const moved: Enemy[] = []
  for (const e of enemies) {
    if (e.hp <= 0) continue
    // 同行左侧紧邻的植物挡路 → 啃咬它、停止前进
    const blocker = plants.find((p) => p.row === e.row && p.x < e.x && e.x - p.x < 0.7)
    if (blocker) {
      blocker.hp -= 6 * delta
    } else {
      const slow = e.slowUntil > now ? 0.5 : 1
      e.x -= ENEMIES[e.type].speed * slow * w.speedScale * delta
    }
    // 敌人中心到达首格左缘（x<=0.1）就算闯进基地
    if (e.x <= 0.1) {
      lives -= 1
      continue
    }
    moved.push(e)
  }
  kills += enemies.filter((e) => e.hp <= 0).length

  // 5) 阳光 TTL + 天降
  const suns = w.suns
    .filter((s) => s.ttl > delta)
    .map((s) => ({ ...s, ttl: s.ttl - delta }))
  let sunTimer = w.sunTimer - delta
  if (sunTimer <= 0) {
    suns.push({ id: seq++, row: seq % ROWS, x: 1 + (seq % (COLS - 1)), ttl: SUN_TTL })
    sunTimer = SUN_INTERVAL / (w.speedScale === 1 ? 1 : 2)
  }

  // 6) 胜负
  let status: WorldStatus = 'playing'
  let winDelay = w.winDelay
  if (lives <= 0) status = 'lost'
  else if (pending.length === 0 && moved.length === 0) {
    if (winDelay > 0) winDelay = Math.max(0, winDelay - delta)
    if (winDelay <= 0) status = 'won'
  }

  return {
    ...w,
    time: now,
    winDelay,
    status,
    wave: waveOf({ ...w, spawnQueue: pending, time: now }),
    lives,
    sun: w.sun,
    kills,
    seq,
    enemies: moved,
    plants: plants.filter((p) => p.hp > 0),
    bullets: liveBullets,
    suns,
    spawnQueue: pending,
    sunTimer,
  }
}
