// 引擎不变量：种植/阳光/向日葵产阳光/射击/樱桃/大嘴花/啃咬/小推车/胜负/题目队列
import { describe, it, expect } from 'vitest'
import {
  createWorld, tickWorld, addPlant, collectSun, consumeQuestion, recordAnswer,
  canPlant, waveOf, ROWS, COLS, LIVES, START_SUN, SUN_VALUE, PLANTS, PLANT_KEYS,
  type World,
} from './wordGuardEngine'
import { collectLessonWords } from './wordGuard'

const words = collectLessonWords({})
const base = (opts?: Parameters<typeof createWorld>[2]) => createWorld(words, 1, opts)

function blankWorld(): World {
  const w = base()
  // 留一个很晚的待出生敌人，避免「队列空 + 场上空」被判胜导致 tick 提前返回
  return { ...w, spawnQueue: [{ type: 'normal', row: 0, at: 9999, wave: 1 }], enemies: [], sunTimer: 999 }
}

function enemy(row = 0, x = 5, hp = 180) {
  return { id: 99, type: 'normal' as const, row, x, hp, maxHp: 180, eating: false }
}

describe('世界初始化', () => {
  it('5 行 9 列、初始生命/阳光正确，按局时排 5 波', () => {
    expect(ROWS).toBe(5)
    expect(COLS).toBe(9)
    const w = base()
    expect(w.lives).toBe(LIVES)
    expect(w.sun).toBe(START_SUN)
    expect(w.mowers).toHaveLength(ROWS)
    expect(new Set(w.spawnQueue.map((s) => s.wave)).size).toBe(5)
    expect(waveOf(w)).toBe(1)
  })

  it('7 种植物都有素材卡片定义', () => {
    expect(PLANT_KEYS).toHaveLength(7)
    PLANT_KEYS.forEach((k) => expect(PLANTS[k].card).toMatch(/\.png$/))
  })

  it('2 分钟局只排 3 波；winTest 无待出生', () => {
    expect(base({ duration: 2 }).totalWaves).toBe(3)
    expect(base({ winTest: true }).spawnQueue).toHaveLength(0)
  })
})

describe('种植与阳光', () => {
  it('阳光不足/格子已占不能种，成功则扣费', () => {
    const w = base()
    expect(canPlant({ ...w, sun: 10 }, 'peashooter')).toBe(false)
    const planted = addPlant(w, 'peashooter', 1, 2)
    expect(planted.sun).toBe(START_SUN - PLANTS.peashooter.cost)
    expect(planted.plants).toHaveLength(1)
    expect(addPlant(planted, 'peashooter', 1, 2).plants).toHaveLength(1) // 同格不重复
  })

  it('收集阳光按 id 生效且只加一次', () => {
    const w: World = { ...base(), suns: [{ id: 7, row: 1, x: 3, ttl: 5, sky: true }] }
    const after = collectSun(w, 7)
    expect(after.sun).toBe(w.sun + SUN_VALUE)
    expect(collectSun(after, 7).sun).toBe(after.sun)
  })

  it('向日葵定时产阳光', () => {
    let w: World = { ...blankWorld(), plants: [addPlant(blankWorld(), 'sunflower', 0, 0).plants[0]] }
    w = { ...w, plants: w.plants.map((p) => ({ ...p, timer: 0.05 })) }
    const after = tickWorld(w, 0.05)
    expect(after.suns.length).toBeGreaterThan(0)
    expect(after.suns[0].sky).toBe(false)
  })
})

describe('战斗', () => {
  it('敌人持续左移', () => {
    const w: World = { ...blankWorld(), enemies: [enemy()] }
    expect(tickWorld(w, 0.05).enemies[0].x).toBeLessThan(5)
  })

  it('豌豆射手自动射击并击杀', () => {
    let w: World = {
      ...blankWorld(),
      enemies: [enemy(0, 5, 20)],
      plants: [{ id: 1, type: 'peashooter', row: 0, col: 2, x: 2.5, hp: 300, maxHp: 300, cooldown: 0, timer: 0, digesting: false, bornAt: 0 }],
    }
    for (let i = 0; i < 100; i++) w = tickWorld(w, 0.05)
    expect(w.kills).toBe(1)
    expect(w.enemies).toHaveLength(0)
  })

  it('双发射手一次发 2 颗子弹', () => {
    const w: World = {
      ...blankWorld(), enemies: [enemy(0, 6)],
      plants: [{ id: 1, type: 'repeater', row: 0, col: 2, x: 2.5, hp: 300, maxHp: 300, cooldown: 0, timer: 0, digesting: false, bornAt: 0 }],
    }
    expect(tickWorld(w, 0.05).bullets.length).toBe(2)
  })

  it('樱桃炸弹秒杀 3×3 范围', () => {
    const w: World = {
      ...blankWorld(),
      enemies: [enemy(0, 2, 999), enemy(1, 2, 999), enemy(4, 2, 999)],
      plants: [{ id: 1, type: 'cherrybomb', row: 0, col: 2, x: 2.5, hp: 100, maxHp: 100, cooldown: 0, timer: 0, digesting: false, bornAt: -1 }],
    }
    const after = tickWorld(w, 0.05)
    expect(after.kills).toBe(2) // 同行+相邻行被炸，第 4 行幸免
    expect(after.plants).toHaveLength(0) // 炸弹消失
  })

  it('大嘴花吞掉紧邻敌人并进入咀嚼', () => {
    const w: World = {
      ...blankWorld(), enemies: [enemy(0, 2.8, 999)],
      plants: [{ id: 1, type: 'chomper', row: 0, col: 2, x: 2.5, hp: 300, maxHp: 300, cooldown: 0, timer: 0, digesting: false, bornAt: 0 }],
    }
    const after = tickWorld(w, 0.05)
    expect(after.kills).toBe(1)
    expect(after.plants[0].digesting).toBe(true)
  })

  it('坚果墙被啃掉血，敌人停住', () => {
    const w: World = {
      ...blankWorld(), enemies: [enemy(0, 2.8)],
      plants: [{ id: 1, type: 'wallnut', row: 0, col: 2, x: 2.5, hp: 1200, maxHp: 1200, cooldown: 0, timer: 0, digesting: false, bornAt: 0 }],
    }
    const after = tickWorld(w, 0.05)
    expect(after.plants[0].hp).toBeLessThan(1200)
    expect(after.enemies[0].x).toBe(2.8)
  })

  it('小推车清掉本行敌人且一次性', () => {
    const w: World = { ...blankWorld(), enemies: [enemy(0, 0.1), enemy(0, 0.3)] }
    const after = tickWorld(w, 0.05)
    expect(after.kills).toBe(2)
    expect(after.lives).toBe(LIVES)
    expect(after.mowers.find((m) => m.row === 0)!.used).toBe(true)
    // 第二次同行走敌人无推车可用，扣心
    const w2: World = { ...after, enemies: [enemy(0, 0.1)] }
    expect(tickWorld(w2, 0.05).lives).toBe(LIVES - 1)
  })
})

describe('胜负与题目', () => {
  it('心归零 → lost', () => {
    const w: World = { ...blankWorld(), lives: 1, mowers: [], enemies: [enemy(0, 0.1)] }
    expect(tickWorld(w, 0.05).status).toBe('lost')
  })

  it('winTest 延迟后胜利', () => {
    let w = base({ winTest: true })
    expect(tickWorld(w, 0.05).status).toBe('playing')
    for (let i = 0; i < 120; i++) w = tickWorld(w, 0.05)
    expect(w.status).toBe('won')
  })

  it('题目逐题消费不重复，用完自动补充', () => {
    let w = base()
    const ens: string[] = []
    for (let i = 0; i < 40; i++) { const r = consumeQuestion(w); w = r.world; ens.push(r.question!.en) }
    expect(new Set(ens).size).toBe(40)
    expect(consumeQuestion(w).question).not.toBeNull()
  })

  it('答题计数正确累积', () => {
    let w = base()
    w = recordAnswer(w, true); w = recordAnswer(w, false)
    expect(w.answerCount).toBe(2)
    expect(w.correctCount).toBe(1)
  })
})
