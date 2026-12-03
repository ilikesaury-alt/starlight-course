// 单词守卫战 · 双人对战视图（同屏分区竞速）
// 对战逻辑在 wordGuardDuel（纯函数），本组件只管 rAF 轮次与双方答题 UI。
import { useEffect, useRef, useState } from 'react'
import type { Word } from '@/data/starlight'
import {
  createDuel, nextRound, answerDuel, isLocked,
  type DuelState, type Side,
} from '@/data/wordGuardDuel'
import { recordWgAnswer } from '@/data/wordGuardStats'
import { useCourseStore } from '@/store/useCourseStore'
import SpeakButton from './SpeakButton'

const ASSET = '/wg-assets'
const UNIT_IMG: Record<string, string> = {
  peashooter: 'plants/peashooter/idle/idle_00.png',
  repeater: 'plants/repeater/idle/idle_00.png',
  gatlingpea: 'plants/gatlingpea/idle/idle_00.png',
  normal: 'zombies/run/run_05.png',
  cone: 'zombies/run/run_05.png',
  bucket: 'zombies/run/run_05.png',
}

export default function WordGuardDuelView({ pool, testMode, onExit }: {
  pool: Word[]
  testMode: boolean
  onExit: (result: { correct: number; total: number }) => void
}) {
  const addWrongWord = useCourseStore((s) => s.addWrongWord)
  const recordActivity = useCourseStore((s) => s.recordActivity)
  const [duel, setDuel] = useState<DuelState>(() => createDuel(pool, Date.now(), testMode))
  const [now, setNow] = useState(0)
  const [feedback, setFeedback] = useState<{ side: Side; correct: boolean } | null>(null)
  const stateRef = useRef(duel)
  const startRef = useRef(performance.now())
  const nextRoundAt = useRef(0)

  useEffect(() => { stateRef.current = duel }, [duel])

  // 轮次时钟：开局与每轮间隔后出下一题
  useEffect(() => {
    let raf = 0
    const loop = () => {
      const elapsed = performance.now() - startRef.current
      setNow(elapsed)
      const d = stateRef.current
      if (d.status === 'playing' && !d.question && elapsed >= nextRoundAt.current) {
        const next = nextRound(d)
        stateRef.current = next
        setDuel(next)
        setFeedback(null)
      }
      if (d.status === 'playing' && d.answeredBy && elapsed >= d.answeredAt + d.roundGap) {
        // 本轮结算完，进入下一轮
        const next = { ...d, question: null }
        stateRef.current = next
        setDuel(next)
        nextRoundAt.current = elapsed + 0.2
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // 开局第一轮
  useEffect(() => {
    if (duel.round === 0) {
      const next = nextRound(duel)
      stateRef.current = next
      setDuel(next)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const answer = (side: Side, i: number) => {
    const d = stateRef.current
    if (!d.question || d.status !== 'playing') return
    if (isLocked(d, side, now)) return
    const correct = i === d.question.answer
    const ms = Math.round(now - (d.answeredAt && d.answeredBy ? d.answeredAt : elapsedRoundStart(d, now)))
    const next = answerDuel(d, side, correct, ms, now)
    stateRef.current = next
    setDuel(next)
    setFeedback({ side, correct })
    recordActivity('practice', 'wordguard')
    recordWgAnswer({
      en: d.question.en, zh: d.question.zh, correct, ms,
      mode: 'duel', at: Date.now(),
    })
    if (!correct) {
      addWrongWord({
        en: d.question.en, zh: d.question.zh, emoji: d.question.emoji,
        from: '单词守卫战·对战', module: 'wordguard',
      })
    }
  }

  // 结束后通知父组件结算星数
  const settledRef = useRef(false)
  useEffect(() => {
    if (duel.status === 'done' && !settledRef.current) {
      settledRef.current = true
      onExit({ correct: duel.correct.plant + duel.correct.zombie, total: duel.attempts.plant + duel.attempts.zombie })
    }
  }, [duel.status, duel.correct, duel.attempts, onExit])

  const q = duel.question
  const player = (side: Side) => {
    const isPlant = side === 'plant'
    const hp = duel.hp[side]
    const locked = isLocked(duel, side, now)
    const streak = duel.streak[side]
    return (
      <div className={`wg-duel-side ${isPlant ? 'is-plant' : 'is-zombie'}`}>
        <h3>{isPlant ? '🌻 植物方' : '🧟 僵尸方'}</h3>
        <div className="wg-duel-hp" aria-label={`基地血量 ${hp}`}>
          {'❤️'.repeat(hp)}{'🖤'.repeat(5 - hp)}
        </div>
        <p className="wg-duel-meta">答对 {duel.correct[side]} · 连击 {streak}{locked && ' · 🔒被锁定'}</p>
        <div className="wg-duel-units">
          {duel.units.filter((u) => u.side === side).slice(-5).map((u) => (
            <img key={u.id} src={`${ASSET}/${UNIT_IMG[u.type]}`} alt="" className="wg-duel-unit"
              title={`${u.type} ×${u.power}`} />
          ))}
        </div>
        <div className="wg-duel-options" role="group" aria-label={`${side} 答题区`}>
          {q?.options.map((opt, i) => (
            <button type="button" key={`${side}-${i}`} data-testid={`wg-duel-choice-${side}`}
              className="wg-duel-choice" disabled={locked || !q || duel.answeredBy !== null}
              onClick={() => answer(side, i)}>
              <small>{isPlant ? ['A', 'B', 'C', 'D'][i] : ['J', 'K', 'L', ';'][i]}</small> {opt}
            </button>
          ))}
        </div>
        {feedback?.side === side && (
          <p className={`wg-duel-fb ${feedback.correct ? 'ok' : 'no'}`} role="status">
            {feedback.correct ? '✅ 抢到了！召唤守卫' : '❌ 答错啦，再接再厉'}
          </p>
        )}
      </div>
    )
  }

  return (
    <section className="wg-duel" data-testid="wg-duel">
      <div className="wg-duel-round" data-testid="wg-duel-round">第 {duel.round} 轮 · 先答对者召唤兵种</div>
      <div className="wg-duel-arena">
        <div className="wg-duel-lane">
          {duel.units.map((u) => (
            <img key={u.id} src={`${ASSET}/${UNIT_IMG[u.type]}`} alt="" className="wg-duel-token" />
          ))}
        </div>
      </div>
      {q && (
        <div className="wg-duel-question" data-testid="wg-duel-question">
          <span>「<b>{q.zh}</b>」</span>
          <SpeakButton text={q.en} />
        </div>
      )}
      <div className="wg-duel-players">{player('plant')}{player('zombie')}</div>
      {duel.status === 'done' && (
        <div className="wg-duel-over" data-testid="wg-duel-over">
          🏆 {duel.winner === 'plant' ? '植物方' : '僵尸方'}获胜！
        </div>
      )}
    </section>
  )
}

function elapsedRoundStart(d: DuelState, now: number): number {
  return Math.max(0, now - 7000)
}
