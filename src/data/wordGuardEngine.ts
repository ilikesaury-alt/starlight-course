// 单词守卫战 · 纯游戏引擎（无 React 依赖，可单测）
// 对标 pvz-edu：5×9 草坪 / 7 种植物 / 3 种僵尸 / 小推车 / 答题种植 / 双人对战。
// tickWorld 纯函数返回新世界，不 mutate 输入。所有数值集中在常量区。

import { buildRound, type WordGuardQuestion } from './wordGuard'
import type { Word } from './starlight'

export const ROWS = 5
export const COLS = 9
export const LIVES = 3
export const START_SUN = 150
export const SUN_INTERVAL = 9
export const SUN_VALUE = 25
export const SUN_TTL = 12
export const BULLET_SPEED = 5.5

// 植物定义：cost/hp/dmg/rate/shots/特殊。帧数对齐 pvz-edu 素材。
export const PLANTS = {
  sunflower: { name: '向日葵', cost: 50, hp: 300, produce: 9, idle: 18, emoji: '🌻', card: 'SunFlower.png' },
  wallnut: { name: '坚果墙', cost: 50, hp: 1200, idle: 16, emoji: '🌰', card: 'WallNut.png' },
  peashooter: { name: '豌豆射手', cost: 100, hp: 300, dmg: 20, rate: 1.4, shots: 1, idle: 8, attack: 8, emoji: '🌱', card: 'Peashooter.png' },
  repeater: { name: '双发射手', cost: 200, hp: 300, dmg: 20, rate: 1.4, shots: 2, idle: 15, attack: 15, emoji: '🌿', card: 'Repeater.png' },
  gatlingpea: { name: '机枪豌豆', cost: 175, hp: 300, dmg: 20, rate: 1.6, shots: 4, idle: 13, attack: 13, emoji: '🔫', card: 'GatlingPea.png' },
  cherrybomb: { name: '樱桃炸弹', cost: 150, hp: 100, boom: true, idle: 7, attack: 5, emoji: '🍒', card: 'CherryBomb.png' },
  chomper: { name: '大嘴花', cost: 150, hp: 300, chomp: true, chewTime: 3.5, idle: 13, attack: 9, digest: 6, emoji: '🪴', card: 'Chomper.png' },
} as const
export type PlantType = keyof typeof PLANTS
export const PLANT_KEYS = Object.keys(PLANTS) as PlantType[]

export const ENEMIES = {
  normal: { name: '普通僵尸', hp: 180, speed: 0.12, emoji: '🧟' },
  cone: { name: '路障僵尸', hp: 360, speed: 0.12, emoji: '🧟‍♂️' },
  bucket: { name: '铁桶僵尸', hp: 600, speed: 0.1, emoji: '🧟‍♀️' },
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
  /** 向日葵产阳光计时 / 大嘴花咀嚼计时 */
  timer: number
  digesting: boolean
  bornAt: number
}
export interface Enemy {
  id: number
  type: EnemyType
  row: number
  x: number
  hp: number
  maxHp: number
  eating: boolean
}
export interface Bullet {
  id: number
  row: number
  x: number
  damage: number
}
export interface Sun {
  id: number
  row: number
  x: number
  ttl: number
  /** 天降(true) 还是向日葵产出 */
  sky: boolean
}
export interface Lawnmower {
  row: number
  used: boolean
  x: number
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
  damageScale: number
  enemies: Enemy[]
  plants: Plant[]
  bullets: Bullet[]
  suns: Sun[]
  mowers: Lawnmower[]
  spawnQueue: { type: EnemyType; row: number; at: number; wave: number }[]
  sunTimer: number
  questions: WordGuardQuestion[]
  questionIdx: number
  words: Word[]
  seed: number
  winDelay: number
  totalWaves: number
  duration: number
  correctCount: number
  answerCount: number
}

interface WorldOptions {
  fast?: boolean
  winTest?: boolean
  /** 局时档位：2/3/5 分钟 */
  duration?: number
  /** 敌人速度倍率 */
  speedScale?: number
  /** 植物攻击力倍率 */
  damageScale?: number
}

function buildWaves(duration: number): EnemyType[][] {
  const base: EnemyType[][] = [
    ['normal', 'normal', 'normal'],
    ['normal', 'cone', 'normal', 'normal'],
    ['normal', 'cone', 'bucket', 'normal', 'cone'],
    ['cone', 'normal', 'bucket', 'normal', 'cone', 'normal'],
    ['normal', 'bucket', 'cone', 'normal', 'bucket', 'cone', 'normal', 'bucket'],
  ]
  // 2 分钟用前 3 波，3 分钟用前 4 波，5 分钟全 5 波
  return base.slice(0, duration <= 2 ? 3 : duration === 3 ? 4 : 5)
}

export function createWorld(words: Word[], seed: number, opts: WorldOptions = {}): World {
  const duration = opts.duration ?? 5
  const fast = opts.fast ? 10 : 1
  const waves = buildWaves(duration)
  const spawnQueue: World['spawnQueue'] = []
  if (!opts.winTest) {
    let at = 2
    waves.forEach((wave, wi) => {
      wave.forEach((type, i) => {
        spawnQueue.push({ type, row: i % ROWS, at, wave: wi + 1 })
        at += 1.1
      })
      at += 3
    })
    if (fast !== 1) spawnQueue.forEach((s) => (s.at = s.at / fast))
  }
  return {
    time: 0, status: 'playing', wave: 1, lives: LIVES,
    sun: START_SUN, kills: 0, seq: 1,
    speedScale: (opts.speedScale ?? 1) * fast,
    damageScale: opts.damageScale ?? 1,
    enemies: [], plants: [], bullets: [], suns: [],
    mowers: Array.from({ length: ROWS }, (_, row) => ({ row, used: false, x: 0 })),
    spawnQueue,
    sunTimer: SUN_INTERVAL / (fast === 1 ? 1 : 2),
    questions: buildRound(words, seed, 40),
    questionIdx: 0, words, seed,
    winDelay: opts.winTest ? 5 : 0,
    totalWaves: waves.length, duration,
    correctCount: 0, answerCount: 0,
  }
}

export function waveOf(w: World): number {
  const next = w.spawnQueue.find((s) => s.at > w.time)
  return next ? next.wave : w.totalWaves
}

export function canPlant(w: World, type: PlantType): boolean {
  return w.status === 'playing' && w.sun >= PLANTS[type].cost
}

export function addPlant(w: World, type: PlantType, row: number, col: number): World {
  if (!canPlant(w, type)) return w
  if (w.plants.some((p) => p.row === row && p.col === col)) return w
  const spec = PLANTS[type]
  const plant: Plant = {
    id: w.seq, type, row, col, x: col + 0.5,
    hp: spec.hp, maxHp: spec.hp, cooldown: 0,
    timer: 'produce' in spec ? spec.produce : ('chewTime' in spec ? spec.chewTime : 0),
    digesting: false, bornAt: w.time,
  }
  return { ...w, sun: w.sun - spec.cost, seq: w.seq + 1, plants: [...w.plants, plant] }
}

export function collectSun(w: World, id: number): World {
  const sun = w.suns.find((s) => s.id === id)
  if (!sun) return w
  return { ...w, sun: w.sun + SUN_VALUE, suns: w.suns.filter((s) => s.id !== id) }
}

export function consumeQuestion(w: World): { world: World; question: WordGuardQuestion | null } {
  const q = w.questions[w.questionIdx]
  if (q) return { world: { ...w, questionIdx: w.questionIdx + 1 }, question: q }
  const questions = buildRound(w.words, w.seed + w.questionIdx + 1, 40)
  return { world: { ...w, questions, questionIdx: 1 }, question: questions[0] ?? null }
}

/** 答对/答错记录（对战与单人共用） */
export function recordAnswer(w: World, correct: boolean): World {
  return {
    ...w,
    answerCount: w.answerCount + 1,
    correctCount: w.correctCount + (correct ? 1 : 0),
  }
}

export function tickWorld(w: World, dt: number): World {
  if (w.status !== 'playing') return w
  const delta = Math.min(Math.max(dt, 0), 0.05)
  const now = w.time + delta
  let seq = w.seq
  let lives = w.lives
  let kills = w.kills

  // 出生
  const enemies: Enemy[] = w.enemies.map((e) => ({ ...e }))
  const pending: World['spawnQueue'] = []
  for (const s of w.spawnQueue) {
    if (s.at <= now) {
      const spec = ENEMIES[s.type]
      enemies.push({ id: seq++, type: s.type, row: s.row, x: COLS - 0.3, hp: spec.hp, maxHp: spec.hp, eating: false })
    } else pending.push(s)
  }

  // 植物行为
  const plants = w.plants.map((p) => ({ ...p }))
  const bullets = w.bullets.slice()
  const suns = w.suns.map((s) => ({ ...s }))
  for (const p of plants) {
    const spec = PLANTS[p.type]
    if ('produce' in spec) {
      p.timer -= delta
      if (p.timer <= 0) {
        suns.push({ id: seq++, row: p.row, x: p.x, ttl: SUN_TTL, sky: false })
        p.timer = spec.produce
      }
      continue
    }
    if ('boom' in spec) {
      // 樱桃炸弹：种下 0.6s 后爆炸，3×3 范围秒杀
      if (now - p.bornAt > 0.6) {
        for (const e of enemies) {
          if (e.hp > 0 && Math.abs(e.row - p.row) <= 1 && Math.abs(e.x - p.x) <= 1.5) e.hp = 0
        }
        p.hp = 0
      }
      continue
    }
    if ('chomp' in spec) {
      if (p.digesting) {
        p.timer -= delta
        if (p.timer <= 0) p.digesting = false
        continue
      }
      const prey = enemies.find((e) => e.hp > 0 && e.row === p.row && e.x > p.x && e.x - p.x < 1.2)
      if (prey) {
        prey.hp = 0
        p.digesting = true
        p.timer = spec.chewTime
      }
      continue
    }
    if (!('dmg' in spec)) continue
    p.cooldown -= delta
    const target = enemies
      .filter((e) => e.hp > 0 && e.row === p.row && e.x > p.x)
      .sort((a, b) => a.x - b.x)[0]
    if (p.cooldown > 0 || !target) continue
    for (let i = 0; i < (spec.shots ?? 1); i++) {
      bullets.push({ id: seq++, row: p.row, x: p.x + 0.3 + i * 0.12, damage: spec.dmg * w.damageScale })
    }
    p.cooldown = spec.rate
  }

  // 子弹飞行/碰撞
  const liveBullets: Bullet[] = []
  for (const b of bullets) {
    const nx = b.x + BULLET_SPEED * delta
    const hit = enemies.find((e) => e.hp > 0 && e.row === b.row && e.x <= nx + 0.2 && e.x >= b.x - 0.2)
    if (hit) { hit.hp -= b.damage; continue }
    if (nx < COLS + 0.5) liveBullets.push({ ...b, x: nx })
  }

  // 敌人移动 / 啃咬 / 小推车 / 到终点
  const mowers = w.mowers.map((m) => ({ ...m }))
  const moved: Enemy[] = []
  for (const e of enemies) {
    if (e.hp <= 0) continue
    const blocker = plants.find((p) => p.row === e.row && p.x < e.x && e.x - p.x < 0.8 && !p.digesting)
    if (blocker) {
      e.eating = true
      blocker.hp -= 100 * delta
    } else {
      e.eating = false
      e.x -= ENEMIES[e.type].speed * w.speedScale * delta
    }
    if (e.x <= 0.2) {
      const mower = mowers.find((m) => m.row === e.row && !m.used)
      if (mower) {
        // 小推车清掉本行全部敌人，一次性
        mower.used = true
        for (const other of enemies) if (other.row === e.row) other.hp = 0
      } else {
        lives -= 1
      }
      continue
    }
    moved.push(e)
  }
  kills += enemies.filter((e) => e.hp <= 0).length

  // 阳光 TTL / 天降
  const keptSuns = suns.filter((s) => s.ttl > delta).map((s) => ({ ...s, ttl: s.ttl - delta }))
  let sunTimer = w.sunTimer - delta
  if (sunTimer <= 0) {
    keptSuns.push({ id: seq++, row: seq % ROWS, x: 1 + (seq % (COLS - 1)), ttl: SUN_TTL, sky: true })
    sunTimer = SUN_INTERVAL / (w.speedScale === 1 ? 1 : 2)
  }

  // 胜负
  let status: WorldStatus = 'playing'
  let winDelay = w.winDelay
  if (lives <= 0) status = 'lost'
  else if (pending.length === 0 && moved.length === 0) {
    if (winDelay > 0) winDelay = Math.max(0, winDelay - delta)
    if (winDelay <= 0) status = 'won'
  }

  return {
    ...w, time: now, status, winDelay, wave: waveOf({ ...w, spawnQueue: pending, time: now }),
    lives, kills, seq,
    enemies: moved,
    plants: plants.filter((p) => p.hp > 0),
    bullets: liveBullets,
    suns: keptSuns,
    mowers, spawnQueue: pending, sunTimer,
  }
}
