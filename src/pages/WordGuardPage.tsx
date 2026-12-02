// 单词守卫战 /word-guard —— 真·实时塔防
// 敌人持续推进 / 植物自动射击 / 阳光可收 / 答题才能种植（答题时游戏暂停）。
// 接线：recordActivity('practice') → 周报；错词 addWrongWord(wordguard) → 错题本；
//      结算 addStars(quizStars)。刻意不调 recordReview —— 不进 SRS 复习队列。
// 游戏逻辑在 wordGuardEngine（纯函数），本页只管 rAF 循环与交互。
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, RotateCcw, ShieldCheck, Sun } from 'lucide-react'
import { useCourseStore } from '@/store/useCourseStore'
import { collectLessonWords, type WordGuardQuestion } from '@/data/wordGuard'
import {
  createWorld, tickWorld, addPlant, collectSun, consumeQuestion, canPlant, waveOf,
  PLANTS, ENEMIES, ROWS, COLS, type World, type PlantType, type WorldStatus,
} from '@/data/wordGuardEngine'
import { quizStars } from '@/utils/stars'
import SpeakButton from '@/components/SpeakButton'
import Confetti from '@/components/Confetti'

type Phase = 'setup' | 'play' | 'report'

interface PendingCell {
  type: PlantType
  row: number
  col: number
}

export default function WordGuardPage() {
  const lessonCompleted = useCourseStore((s) => s.lessonCompleted)
  const recordActivity = useCourseStore((s) => s.recordActivity)
  const addWrongWord = useCourseStore((s) => s.addWrongWord)
  const addStars = useCourseStore((s) => s.addStars)

  const [params] = useSearchParams()
  const testFast = params.get('wgtest') === '1'
  const testWin = params.get('wgtest') === 'win'

  const [phase, setPhase] = useState<Phase>('setup')
  const [render, setRender] = useState<World | null>(null)
  const [selected, setSelected] = useState<PlantType | null>(null)
  const [pending, setPending] = useState<PendingCell | null>(null)
  const [question, setQuestion] = useState<WordGuardQuestion | null>(null)
  const [quizPicked, setQuizPicked] = useState<number | null>(null)
  const [quizWrong, setQuizWrong] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [answerCount, setAnswerCount] = useState(0)
  const [settledStars, setSettledStars] = useState(0)
  const [finalStatus, setFinalStatus] = useState<WorldStatus>('playing')

  const worldRef = useRef<World | null>(null)
  const pausedRef = useRef(false)
  const selectedRef = useRef<PlantType | null>(null)
  const frameRef = useRef<number | null>(null)
  // 计数镜像：rAF 循环读它结算，避免因依赖 state 而重启循环或读到旧值
  const countsRef = useRef({ correct: 0, answer: 0 })

  const pool = useMemo(() => collectLessonWords(lessonCompleted), [lessonCompleted])

  useEffect(() => {
    selectedRef.current = selected
  }, [selected])

  const start = () => {
    const w = createWorld(pool, Date.now(), { fast: testFast, winTest: testWin })
    worldRef.current = w
    setRender(w)
    setCorrectCount(0)
    setAnswerCount(0)
    countsRef.current = { correct: 0, answer: 0 }
    setSelected(null)
    setPending(null)
    setQuestion(null)
    setQuizPicked(null)
    setQuizWrong(false)
    pausedRef.current = false
    setPhase('play')
  }

  // rAF 主循环：所有权威状态走 ref，避免闭包陷阱
  useEffect(() => {
    if (phase !== 'play') return
    let last = performance.now()
    const loop = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const w = worldRef.current
      if (w && !pausedRef.current && w.status === 'playing') {
        const next = tickWorld(w, dt)
        worldRef.current = next
        setRender(next)
        if (next.status !== 'playing') {
          setFinalStatus(next.status)
          const earned = quizStars(countsRef.current.correct, countsRef.current.answer)
          setSettledStars(earned)
          setPhase('report')
          addStars(earned)
          return
        }
      }
      frameRef.current = requestAnimationFrame(loop)
    }
    frameRef.current = requestAnimationFrame(loop)
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [phase, addStars])

  // 点植物卡（选中或取消）
  const chooseCard = (type: PlantType) => {
    const w = worldRef.current
    if (!w || !canPlant(w, type)) return
    setSelected((cur) => (cur === type ? null : type))
  }

  // 点草坪格：阳光够 → 出题并暂停
  const chooseCell = (row: number, col: number) => {
    const w = worldRef.current
    const type = selectedRef.current
    if (!w || !type || !canPlant(w, type)) return
    if (w.plants.some((p) => p.row === row && p.col === col)) return
    const r = consumeQuestion(w)
    worldRef.current = r.world
    setQuestion(r.question)
    setPending({ type, row, col })
    setQuizPicked(null)
    setQuizWrong(false)
    pausedRef.current = true
  }

  // 答题：答对种下植物、恢复战斗；答错记录错词、允许重试
  const answer = (i: number) => {
    if (!question || !pending || quizPicked !== null) return
    const w = worldRef.current
    if (!w) return
    const correct = i === question.answer
    setQuizPicked(i)
    setAnswerCount((n) => n + 1)
    countsRef.current.answer += 1
    recordActivity('practice', 'wordguard')
    if (correct) {
      setCorrectCount((n) => n + 1)
      countsRef.current.correct += 1
      const next = addPlant(w, pending.type, pending.row, pending.col)
      worldRef.current = next
      setRender(next)
      setQuestion(null)
      setPending(null)
      setSelected(null)
      selectedRef.current = null
      pausedRef.current = false
    } else {
      setQuizWrong(true)
      addWrongWord({
        en: question.en,
        zh: question.zh,
        emoji: question.emoji,
        from: '单词守卫战',
        module: 'wordguard',
      })
    }
  }

  // 答错后「再试一次」：重新出一道题，仍暂停
  const retry = () => {
    const w = worldRef.current
    if (!w) return
    const r = consumeQuestion(w)
    worldRef.current = r.world
    setQuestion(r.question)
    setQuizPicked(null)
    setQuizWrong(false)
  }

  // 放弃种植：恢复战斗
  const giveUp = () => {
    setQuestion(null)
    setPending(null)
    setQuizPicked(null)
    setQuizWrong(false)
    pausedRef.current = false
  }

  const collect = (id: number) => {
    const w = worldRef.current
    if (!w) return
    const next = collectSun(w, id)
    worldRef.current = next
    setRender(next)
  }

  const w = render
  const stars = settledStars

  return (
    <div className="word-guard wg-sheet">
      <header className="wg-head">
        <Link to="/" className="wg-back" aria-label="返回首页">
          <ArrowLeft size={20} strokeWidth={1.9} /> 返回首页
        </Link>
        <h1 className="wg-title">🛡️ 单词守卫战</h1>
        <p className="wg-sub">选守卫 → 点草坪 → 答对单词题就能种下它，守住基地！</p>
      </header>

      {phase === 'setup' && (
        <section className="wg-setup">
          <div className="wg-setup-card">
            <div className="wg-setup-emoji" aria-hidden="true">🌱🌰❄️ 👾</div>
            <p>迷糊怪要来偷单词星球啦！三种守卫各显神通：<b>豌豆</b>远射、<b>坚果</b>挡路、<b>冰豆</b>减速。</p>
            <ul className="wg-rules">
              <li>☀️ 先收阳光，点守卫卡片，再点草坪空格</li>
              <li>📝 答对单词题才能种下守卫（答题时游戏暂停）</li>
              <li>❤️ 守住 5 波、别让 3 颗心掉光就赢啦</li>
            </ul>
            <button type="button" className="wg-start-btn" onClick={start}>
              开始守卫 <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}

      {phase === 'play' && w && (
        <section className="wg-play">
          <div className="wg-status" data-testid="wg-world">
            <span className="wg-lives" aria-label={`剩余生命 ${w.lives}`}>
              {'❤️'.repeat(w.lives)}{'🖤'.repeat(3 - w.lives)}
            </span>
            <span className="wg-sun"><Sun size={16} strokeWidth={2} /> {w.sun}</span>
            <span className="wg-wave" data-testid="wg-wave">第 {waveOf(w)} / 5 波</span>
            <span className="wg-score">击退 {w.kills}</span>
          </div>

          <div className="wg-field" data-testid="wg-field">
            {/* 3 轨 × 7 格 草坪网格 */}
            <div className="wg-grid">
              {Array.from({ length: ROWS }, (_, r) =>
                Array.from({ length: COLS }, (_, c) => (
                  <button
                    type="button"
                    key={`${r}-${c}`}
                    className={`wg-cell${selected ? ' is-target' : ''}`}
                    aria-label={`第 ${r + 1} 行第 ${c + 1} 格`}
                    onClick={() => chooseCell(r, c)}
                  />
                )),
              )}
            </div>

            {/* 植物（绝对定位） */}
            {w.plants.map((p) => (
              <span
                key={p.id}
                className="wg-plant"
                data-testid="wg-plant"
                title={`${PLANTS[p.type].label} ${Math.ceil(p.hp)}/${p.maxHp}`}
                style={{ left: `${(p.x / COLS) * 100}%`, top: `${(p.row / ROWS) * 100}%` }}
              >
                {PLANTS[p.type].emoji}
                {p.hp < p.maxHp && <span className="wg-hpbar"><i style={{ width: `${(p.hp / p.maxHp) * 100}%` }} /></span>}
              </span>
            ))}

            {/* 敌人 */}
            {w.enemies.map((e) => (
              <span
                key={e.id}
                className={`wg-enemy${e.slowUntil > w.time ? ' is-slow' : ''}`}
                data-testid="wg-enemy"
                title={`${ENEMIES[e.type].label} ${Math.ceil(e.hp)}/${e.maxHp}`}
                style={{ left: `${(e.x / COLS) * 100}%`, top: `${(e.row / ROWS) * 100}%` }}
              >
                {ENEMIES[e.type].emoji}
                <span className="wg-hpbar"><i style={{ width: `${Math.max(0, (e.hp / e.maxHp) * 100)}%` }} /></span>
              </span>
            ))}

            {/* 子弹 */}
            {w.bullets.map((b) => (
              <span
                key={b.id}
                className={`wg-bullet${b.ice ? ' is-ice' : ''}`}
                style={{ left: `${(b.x / COLS) * 100}%`, top: `${(b.row / ROWS) * 100}%` }}
              />
            ))}

            {/* 阳光（点击收集） */}
            {w.suns.map((s) => (
              <button
                type="button"
                key={s.id}
                className="wg-sun-drop"
                data-testid="wg-sun"
                aria-label="收集阳光"
                onClick={() => collect(s.id)}
                style={{ left: `${(s.x / COLS) * 100}%`, top: `${(s.row / ROWS) * 100}%` }}
              >
                ☀️
              </button>
            ))}
          </div>

          {/* 植物卡 */}
          <div className="wg-cards">
            {(Object.keys(PLANTS) as PlantType[]).map((type) => {
              const spec = PLANTS[type]
              const affordable = canPlant(w, type)
              return (
                <button
                  type="button"
                  key={type}
                  data-testid={`wg-card-${type}`}
                  className={`wg-card${selected === type ? ' is-selected' : ''}${!affordable ? ' is-disabled' : ''}`}
                  aria-pressed={selected === type}
                  disabled={!affordable}
                  onClick={() => chooseCard(type)}
                >
                  <span className="wg-card-emoji">{spec.emoji}</span>
                  <span className="wg-card-name">{spec.label}</span>
                  <span className="wg-card-cost"><Sun size={13} strokeWidth={2} /> {spec.cost}</span>
                </button>
              )
            })}
          </div>
          <p className="wg-hint">
            {selected ? `已选 ${PLANTS[selected].label}，点草坪空格放下它` : '先点一张守卫卡，再点草坪空格'}
          </p>
        </section>
      )}

      {/* 答题弹窗（游戏暂停） */}
      {phase === 'play' && question && pending && (
        <div className="wg-quiz" data-testid="wg-quiz" role="dialog" aria-label="单词题">
          <div className="wg-quiz-card">
            <p className="wg-quiz-tag">📝 答对才能种下 {PLANTS[pending.type].label}</p>
            <p className="wg-quiz-prompt">
              「<b>{question.zh}</b>」是哪个英文？
            </p>
            <div className="wg-options" role="group" aria-label="选择英文单词">
              {question.options.map((opt, i) => {
                const chosen = quizPicked === i
                const showRight = quizPicked !== null && i === question.answer
                const showWrong = chosen && quizWrong && i !== question.answer
                return (
                  <button
                    type="button"
                    key={opt}
                    data-testid="wg-choice"
                    className={`wg-choice${showRight ? ' is-right' : ''}${showWrong ? ' is-wrong' : ''}`}
                    disabled={quizPicked !== null}
                    onClick={() => answer(i)}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
            {quizPicked !== null && quizWrong && (
              <div className="wg-quiz-feedback" data-testid="wg-quiz-feedback" role="status">
                <p>再记一记：「{question.zh}」是 <b>{question.en}</b></p>
                <SpeakButton text={question.en} />
                <div className="wg-quiz-actions">
                  <button type="button" className="wg-retry-btn" onClick={retry}>再试一次</button>
                  <button type="button" className="wg-giveup-btn" onClick={giveUp}>放弃这次</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'report' && (
        <section className="wg-result" data-testid="wg-result">
          {finalStatus === 'won' && <Confetti />}
          <div className="wg-result-card">
            <div className="wg-result-badge">
              <ShieldCheck size={32} strokeWidth={1.8} />
            </div>
            <h2>{finalStatus === 'won' ? '基地守住啦！' : '再来一次吧！'}</h2>
            <p className="wg-result-stars" data-testid="wg-stars" aria-label={`获得 ${stars} 颗星`}>
              {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
            </p>
            <p className="wg-result-detail">
              答对 {correctCount} / {answerCount} 题 · 击退 {w?.kills ?? 0} 只迷糊怪
              {answerCount > correctCount && ' · 错词已收进错题本'}
            </p>
            <div className="wg-result-actions">
              <button type="button" className="wg-start-btn" onClick={start}>
                <RotateCcw size={18} strokeWidth={1.9} /> 再玩一次
              </button>
              <Link to="/wrong" className="wg-result-link">去错题本看看 →</Link>
              <Link to="/" className="wg-result-link">返回首页</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
