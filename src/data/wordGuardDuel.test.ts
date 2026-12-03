import { describe, it, expect } from 'vitest'
import {
  createDuel, nextRound, answerDuel, isLocked, other, DUEL_BASE_HP,
} from './wordGuardDuel'
import { collectLessonWords } from './wordGuard'

const words = collectLessonWords({})

describe('双人对战引擎', () => {
  it('初始双方满血、无单位', () => {
    const d = createDuel(words, 1)
    expect(d.hp.plant).toBe(DUEL_BASE_HP)
    expect(d.hp.zombie).toBe(DUEL_BASE_HP)
    expect(d.units).toHaveLength(0)
  })

  it('开轮出同题', () => {
    const d = nextRound(createDuel(words, 1))
    expect(d.question).not.toBeNull()
    expect(d.round).toBe(1)
  })

  it('先答对者召唤单位、扣对方血、锁定对方', () => {
    let d = nextRound(createDuel(words, 1))
    d = answerDuel(d, 'plant', true, 800, 1000)
    expect(d.units).toHaveLength(1)
    expect(d.units[0].side).toBe('plant')
    expect(d.hp.zombie).toBe(DUEL_BASE_HP - 1)
    expect(d.answeredBy).toBe('plant')
    expect(isLocked(d, 'zombie', 1000)).toBe(true)
    expect(isLocked(d, 'zombie', 1000 + 3001)).toBe(false)
  })

  it('后答者不能再改变战局', () => {
    let d = nextRound(createDuel(words, 1))
    d = answerDuel(d, 'plant', true, 800, 1000)
    const after = answerDuel(d, 'zombie', true, 900, 1100)
    expect(after.hp.zombie).toBe(d.hp.zombie)
    expect(after.units).toHaveLength(1)
  })

  it('连击升级兵种', () => {
    let d = nextRound(createDuel(words, 1))
    d = answerDuel(d, 'plant', true, 800, 1000)
    expect(d.units[0].type).toBe('peashooter')
    d = nextRound(d)
    d = answerDuel(d, 'plant', true, 700, 9000)
    expect(d.units[1].type).toBe('repeater')
  })

  it('答错不召唤也不给优势，但记尝试', () => {
    let d = nextRound(createDuel(words, 1))
    d = answerDuel(d, 'plant', false, 2000, 1000)
    expect(d.units).toHaveLength(0)
    expect(d.hp.zombie).toBe(DUEL_BASE_HP)
    expect(d.attempts.plant).toBe(1)
    expect(d.answeredBy).toBeNull()
  })

  it('一方基地血量归零 → 对方胜', () => {
    let d = nextRound(createDuel(words, 1))
    d = { ...d, hp: { ...d.hp, zombie: 1 } }
    d = answerDuel(d, 'plant', true, 800, 1000)
    expect(d.status).toBe('done')
    expect(d.winner).toBe('plant')
  })

  it('other 互换', () => {
    expect(other('plant')).toBe('zombie')
    expect(other('zombie')).toBe('plant')
  })
})
