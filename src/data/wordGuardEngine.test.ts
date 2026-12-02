// 塔防引擎不变量：推进 / 碰撞 / 减速 / 啃咬 / 到终点扣心 / 胜负 / 阳光 / 题目队列
import { describe, it, expect } from 'vitest'
import {
  createWorld, tickWorld, addPlant, collectSun, consumeQuestion,
  canPlant, waveOf, LIVES, START_SUN, SUN_VALUE, PLANTS,
  type World,
} from './wordGuardEngine'
import { collectLessonWords } from './wordGuard'

// 用真实词库（前两个单元足够 40 题不重复），而非固定的 14 词小样本
const words = collectLessonWords({})

const base = (opts?: Parameters<typeof createWorld>[2]) => createWorld(words, 1, opts)

/** 造一个只有一只敌人在场、无待出生、波次已排空的受控世界 */
function oneEnemyWorld(type: 'normal' | 'runner' | 'bucket' = 'normal'): World {
  const w = base()
  return {
    ...w,
    spawnQueue: [],
    enemies: [{
      id: 99, type, row: 0, x: 5,
      hp: type === 'bucket' ? 8 : type === 'runner' ? 2 : 3,
      maxHp: type === 'bucket' ? 8 : type === 'runner' ? 2 : 3,
      slowUntil: 0,
    }],
  }
}

describe('世界初始化', () => {
  it('初始生命/阳光正确，敌人按 5 波排好队', () => {
    const w = base()
    expect(w.lives).toBe(LIVES)
    expect(w.sun).toBe(START_SUN)
    expect(w.status).toBe('playing')
    expect(waveOf(w)).toBe(1)
    expect(w.spawnQueue.length).toBeGreaterThan(20)
    expect(new Set(w.spawnQueue.map((s) => s.wave)).size).toBe(5)
  })

  it('winTest 模式：无待出生敌人', () => {
    expect(base({ winTest: true }).spawnQueue).toHaveLength(0)
  })
})

describe('种植与阳光', () => {
  it('阳光不足不能种，够了扣费并放置', () => {
    const w = base()
    expect(canPlant(w, 'ice')).toBe(true) // 初始 100 阳光够冰豆 75
    expect(canPlant({ ...w, sun: 10 }, 'pea')).toBe(false)
    const planted = addPlant(w, 'pea', 1, 2)
    expect(planted.sun).toBe(START_SUN - PLANTS.pea.cost)
    expect(planted.plants).toHaveLength(1)
    expect(planted.plants[0]).toMatchObject({ type: 'pea', row: 1, col: 2, x: 2.5 })
  })

  it('收集阳光按 id 生效且只加一次', () => {
    const w: World = { ...base(), suns: [{ id: 7, row: 1, x: 3, ttl: 5 }] }
    const after = collectSun(w, 7)
    expect(after.sun).toBe(w.sun + SUN_VALUE)
    expect(after.suns).toHaveLength(0)
    expect(collectSun(after, 7).sun).toBe(after.sun) // 再收无效
  })
})

describe('战斗推进', () => {
  it('敌人持续左移', () => {
    const w = oneEnemyWorld()
    const after = tickWorld(w, 0.05)
    expect(after.enemies[0].x).toBeLessThan(w.enemies[0].x)
  })

  it('豌豆守卫自动射击并命中扣血', () => {
    const w: World = {
      ...oneEnemyWorld(),
      plants: [{ id: 1, type: 'pea', row: 0, col: 2, x: 2.5, hp: 6, maxHp: 6, cooldown: 0 }],
    }
    let after = tickWorld(w, 0.05) // 生成子弹
    expect(after.bullets.length).toBeGreaterThan(0)
    for (let i = 0; i < 100; i++) after = tickWorld(after, 0.05) // 子弹飞行命中
    expect(after.enemies.length).toBe(0)
    expect(after.kills).toBe(1)
  })

  it('冰豆守卫命中后敌人进入减速', () => {
    const w: World = {
      ...oneEnemyWorld('bucket'),
      plants: [{ id: 1, type: 'ice', row: 0, col: 2, x: 2.5, hp: 6, maxHp: 6, cooldown: 0 }],
    }
    let after = w
    for (let i = 0; i < 40; i++) after = tickWorld(after, 0.05)
    const enemy = after.enemies[0]
    expect(enemy).toBeDefined()
    expect(enemy.slowUntil).toBeGreaterThan(after.time)
  })

  it('坚果墙阻挡敌人啃咬，血量下降', () => {
    const w: World = {
      ...oneEnemyWorld(),
      enemies: [{ id: 99, type: 'normal', row: 0, x: 2.8, hp: 3, maxHp: 3, slowUntil: 0 }],
      plants: [{ id: 1, type: 'wallnut', row: 0, col: 2, x: 2.5, hp: 20, maxHp: 20, cooldown: 0 }],
    }
    const after = tickWorld(w, 0.05)
    expect(after.plants[0].hp).toBeLessThan(20)
    expect(after.enemies[0].x).toBe(2.8) // 被挡住，没前进
  })

  it('敌人走到最左扣一颗心', () => {
    const w: World = {
      ...oneEnemyWorld(),
      enemies: [{ id: 99, type: 'normal', row: 0, x: 0.01, hp: 3, maxHp: 3, slowUntil: 0 }],
    }
    const after = tickWorld(w, 0.05)
    expect(after.lives).toBe(LIVES - 1)
    expect(after.enemies).toHaveLength(0)
  })
})

describe('胜负', () => {
  it('心归零 → lost', () => {
    const w: World = {
      ...oneEnemyWorld(),
      lives: 1,
      enemies: [{ id: 99, type: 'normal', row: 0, x: 0.01, hp: 3, maxHp: 3, slowUntil: 0 }],
    }
    expect(tickWorld(w, 0.05).status).toBe('lost')
  })

  it('winTest 模式延迟结算；排空队列与敌人后过延迟才 won', () => {
    let w: World = { ...base({ winTest: true }), enemies: [] }
    expect(tickWorld(w, 0.05).status).toBe('playing') // 延迟未到
    for (let i = 0; i < 120; i++) w = tickWorld(w, 0.05) // 6 秒
    expect(w.status).toBe('won')
  })

  it('还有待出生敌人时不算胜利', () => {
    expect(tickWorld(base(), 0.05).status).toBe('playing')
  })
})

describe('题目队列', () => {
  it('逐题消费不重复，用完一轮自动补充', () => {
    let w = base()
    const ens: string[] = []
    for (let i = 0; i < 40; i++) {
      const r = consumeQuestion(w)
      w = r.world
      expect(r.question).not.toBeNull()
      ens.push(r.question!.en)
    }
    expect(new Set(ens).size).toBe(40) // 一轮 40 题不重复
    const more = consumeQuestion(w)
    expect(more.question).not.toBeNull() // 自动补充新一轮
  })
})
