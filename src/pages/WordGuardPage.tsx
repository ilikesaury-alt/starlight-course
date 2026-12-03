// 单词守卫战 /word-guard —— 对标 pvz-edu 的真·游戏化英语练习
// 真实 PVZ 逐帧素材 / 5×9 草坪 / 7 植物 / 3 僵尸 / 小推车 / 答题种植 / 双人对战
// 接线：recordActivity('practice') → 周报；错词 addWrongWord(wordguard) → 错题本；
//      统计写独立 localStorage(wordGuardStats)；结算 addStars(quizStars)；不进 SRS。
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, RotateCcw, ShieldCheck, Sun, Swords, UserRound, Database, BarChart3 } from 'lucide-react'
import { useCourseStore } from '@/store/useCourseStore'
import { useIsParent } from '@/hooks/useViewMode'
import { collectLessonWords, type WordGuardQuestion } from '@/data/wordGuard'
import {
  createWorld, tickWorld, addPlant, collectSun, consumeQuestion, recordAnswer, canPlant, waveOf,
  PLANTS, PLANT_KEYS, ROWS, COLS,
  type World, type PlantType, type Plant, type Enemy, type WorldStatus,
} from '@/data/wordGuardEngine'
import {
  readCustomBank, mergedPool, parseBank, writeCustomBank, clearCustomBank, type BankWord,
} from '@/data/wordGuardBank'
import { useSyncExternalStore } from 'react'
import {
  getWgStatsSnapshot, subscribeWgStats, recordWgAnswer, clearWgStats, summarizeStats,
} from '@/data/wordGuardStats'
import { quizStars } from '@/utils/stars'
import SpeakButton from '@/components/SpeakButton'
import Confetti from '@/components/Confetti'
import WordGuardDuelView from '@/components/WordGuardDuelView'

const ASSET = '/wg-assets'
type Phase = 'menu' | 'setup' | 'play' | 'report'
type Mode = 'solo' | 'duel'
type AnswerMode = 'choice' | 'spell'

interface Config {
  mode: Mode
  duration: number
  speed: number
  power: number
  answerMode: AnswerMode
}
const DEFAULT_CONFIG: Config = { mode: 'solo', duration: 5, speed: 1, power: 1, answerMode: 'choice' }

interface PendingCell { type: PlantType; row: number; col: number }

/** 逐帧图片：按全局 frame 时钟切换 PNG 帧 */
function FrameImg({ dir, prefix, frames, frame, className, style }: {
  dir: string; prefix: string; frames: number; frame: number; className?: string; style?: React.CSSProperties
}) {
  const i = frames > 0 ? frame % frames : 0
  const src = `${ASSET}/${dir}/${prefix}_${String(i).padStart(2, '0')}.png`
  return <img src={src} className={className} style={style} alt="" draggable={false} />
}

/** 植物精灵：攻击时切 attack 帧，闲置 idle（坚果按血量切 idleH/M/L） */
function PlantSprite({ p, frame }: { p: Plant; frame: number }) {
  const spec = PLANTS[p.type]
  const attacking = 'attack' in spec && 'rate' in spec && p.cooldown > spec.rate * 0.6
  if (p.type === 'wallnut') {
    const level = p.hp < 400 ? 'idleL' : p.hp < 800 ? 'idleM' : 'idleH'
    const n = level === 'idleH' ? 16 : level === 'idleM' ? 11 : 15
    return <FrameImg dir={`plants/wallnut`} prefix={level} frames={n} frame={frame} className="wg-sprite" />
  }
  if (p.type === 'sunflower') return <FrameImg dir="plants/sunflower" prefix="idle" frames={18} frame={frame} className="wg-sprite" />
  if (p.type === 'cherrybomb') return <FrameImg dir="plants/cherrybomb" prefix={attacking ? 'attack' : 'idle'} frames={attacking ? 5 : 7} frame={frame} className="wg-sprite" />
  if (p.type === 'chomper') {
    const prefix = p.digesting ? 'digest' : attacking ? 'attack' : 'idle'
    const n = p.digesting ? 6 : attacking ? 9 : 13
    return <FrameImg dir="plants/chomper" prefix={prefix} frames={n} frame={frame} className="wg-sprite" />
  }
  const n = attacking ? (spec.attack ?? 8) : (spec.idle ?? 8)
  return <FrameImg dir={`plants/${p.type}`} prefix={attacking ? 'attack' : 'idle'} frames={n} frame={frame} className="wg-sprite" />
}

function EnemySprite({ e, frame }: { e: Enemy; frame: number }) {
  const prefix = e.eating ? 'attack' : 'run'
  const n = e.eating ? 21 : 31
  return (
    <span className="wg-enemy-wrap">
      <FrameImg dir={`zombies/${prefix}`} prefix={prefix} frames={n} frame={frame} className="wg-sprite wg-zombie" />
      {e.type === 'cone' && <img src={`${ASSET}/hat_cone.svg`} className="wg-hat" alt="" />}
      {e.type === 'bucket' && <img src={`${ASSET}/hat_bucket.svg`} className="wg-hat" alt="" />}
    </span>
  )
}

export default function WordGuardPage() {
  const lessonCompleted = useCourseStore((s) => s.lessonCompleted)
  const recordActivity = useCourseStore((s) => s.recordActivity)
  const addWrongWord = useCourseStore((s) => s.addWrongWord)
  const addStars = useCourseStore((s) => s.addStars)
  const isParent = useIsParent()
  const [params] = useSearchParams()
  const testFast = params.get('wgtest') === '1'
  const testWin = params.get('wgtest') === 'win'

  const [phase, setPhase] = useState<Phase>('menu')
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG)
  const [render, setRender] = useState<World | null>(null)
  const [selected, setSelected] = useState<PlantType | null>(null)
  const [pending, setPending] = useState<PendingCell | null>(null)
  const [question, setQuestion] = useState<WordGuardQuestion | null>(null)
  const [quizPicked, setQuizPicked] = useState<number | null>(null)
  const [quizWrong, setQuizWrong] = useState(false)
  const [spellInput, setSpellInput] = useState('')
  const [pickedChoice, setPickedChoice] = useState<number | null>(null)
  const [bankVersion, setBankVersion] = useState(0)
  const [frame, setFrame] = useState(0)
  const [settledStars, setSettledStars] = useState(0)
  const [finalStatus, setFinalStatus] = useState<WorldStatus>('playing')

  const worldRef = useRef<World | null>(null)
  const pausedRef = useRef(false)
  const selectedRef = useRef<PlantType | null>(null)
  const frameRef = useRef<number | null>(null)
  const frameClock = useRef(0)
  const qStartRef = useRef(0)

  const stats = useSyncExternalStore(subscribeWgStats, getWgStatsSnapshot, getWgStatsSnapshot)
  const summary = useMemo(() => summarizeStats(stats), [stats])
  // bankVersion 变化才重读；readCustomBank 很轻，直接调用避开 hook 依赖告警
  void bankVersion
  const customBank = readCustomBank()
  const pool = useMemo(
    () => mergedPool(collectLessonWords(lessonCompleted), customBank),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessonCompleted, bankVersion],
  )

  useEffect(() => { selectedRef.current = selected }, [selected])

  const start = () => {
    // 对战模式交给 WordGuardDuelView 自管，不创建单人世界
    if (config.mode === 'duel') { setPhase('play'); return }
    const w = createWorld(pool, Date.now(), {
      fast: testFast, winTest: testWin,
      duration: config.duration, speedScale: config.speed, damageScale: config.power,
    })
    worldRef.current = w
    setRender(w)
    setSelected(null); setPending(null); setQuestion(null)
    setQuizPicked(null); setQuizWrong(false); setSpellInput('')
    pausedRef.current = false
    setPhase('play')
  }

  const onDuelExit = useCallback(({ correct, total }: { correct: number; total: number }) => {
    setFinalStatus(correct >= total * 0.5 ? 'won' : 'lost')
    const earned = quizStars(correct, total)
    setSettledStars(earned)
    addStars(earned)
    setPhase('report')
  }, [addStars])

  const settle = (w: World) => {
    setFinalStatus(w.status)
    const earned = quizStars(w.correctCount, w.answerCount)
    setSettledStars(earned)
    setPhase('report')
    addStars(earned)
  }

  // rAF 主循环
  useEffect(() => {
    if (phase !== 'play') return
    let last = performance.now()
    let lastFrame = 0
    const loop = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const w = worldRef.current
      if (w && !pausedRef.current && w.status === 'playing') {
        const next = tickWorld(w, dt)
        worldRef.current = next
        setRender(next)
        if (next.status !== 'playing') { settle(next); return }
      }
      // 帧动画 ~10fps，与游戏 tick 解耦
      frameClock.current += dt
      if (frameClock.current - lastFrame > 0.09) {
        lastFrame = frameClock.current
        setFrame((f) => f + 1)
      }
      frameRef.current = requestAnimationFrame(loop)
    }
    frameRef.current = requestAnimationFrame(loop)
    return () => { if (frameRef.current !== null) cancelAnimationFrame(frameRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, addStars])

  const chooseCard = (type: PlantType) => {
    const w = worldRef.current
    if (!w || !canPlant(w, type)) return
    setSelected((cur) => (cur === type ? null : type))
  }

  const chooseCell = (row: number, col: number) => {
    const w = worldRef.current
    const type = selectedRef.current
    if (!w || !type || !canPlant(w, type)) return
    if (w.plants.some((p) => p.row === row && p.col === col)) return
    const r = consumeQuestion(w)
    worldRef.current = r.world
    setQuestion(r.question); setPending({ type, row, col })
    setQuizPicked(null); setQuizWrong(false); setSpellInput(''); setPickedChoice(null)
    qStartRef.current = performance.now()
    pausedRef.current = true
  }

  /** 作答：choice 点选项 / spell 输入提交，共用 */
  const submitAnswer = (correct: boolean) => {
    if (!question || !pending || quizPicked !== null) return
    const w = worldRef.current
    if (!w) return
    const ms = Math.round(performance.now() - qStartRef.current)
    setQuizPicked(1) // 已作答标记（1=已答）
    setPickedChoice(correct ? question.answer : -1)
    worldRef.current = recordAnswer(w, correct)
    recordActivity('practice', 'wordguard')
    recordWgAnswer({ en: question.en, zh: question.zh, correct, ms, mode: config.mode, at: Date.now() })
    if (correct) {
      const next = addPlant(worldRef.current!, pending.type, pending.row, pending.col)
      worldRef.current = next
      setRender(next)
      setQuestion(null); setPending(null); setSelected(null); selectedRef.current = null
      pausedRef.current = false
    } else {
      setQuizWrong(true)
      addWrongWord({ en: question.en, zh: question.zh, emoji: question.emoji, from: '单词守卫战', module: 'wordguard' })
    }
  }

  const pickChoice = (i: number) => {
    if (!question) return
    submitAnswer(i === question.answer)
  }

  const submitSpell = () => {
    if (!question) return
    const val = spellInput.trim().toLowerCase()
    if (!val) return
    submitAnswer(val === question.en.toLowerCase())
  }

  const retry = () => {
    const w = worldRef.current
    if (!w) return
    const r = consumeQuestion(w)
    worldRef.current = r.world
    setQuestion(r.question); setQuizPicked(null); setQuizWrong(false); setSpellInput(''); setPickedChoice(null)
    qStartRef.current = performance.now()
  }

  const giveUp = () => {
    setQuestion(null); setPending(null); setQuizPicked(null); setQuizWrong(false)
    pausedRef.current = false
  }

  const collect = (id: number) => {
    const w = worldRef.current
    if (!w) return
    const next = collectSun(w, id)
    worldRef.current = next; setRender(next)
  }

  const w = render
  const cellStyle = (row: number, col: number) => ({
    left: `${(col / COLS) * 100}%`, top: `${(row / ROWS) * 100}%`,
    width: `${100 / COLS}%`, height: `${100 / ROWS}%`,
  })
  const entityStyle = (x: number, row: number) => ({
    left: `${(x / COLS) * 100}%`, top: `${((row + 0.5) / ROWS) * 100}%`,
  })

  return (
    <div className="word-guard wg-sheet">
      <header className="wg-head">
        <Link to="/" className="wg-back" aria-label="返回首页"><ArrowLeft size={20} strokeWidth={1.9} /> 返回首页</Link>
        <h1 className="wg-title">🛡️ 单词守卫战</h1>
        <p className="wg-sub">答对单词题，种下守卫，守住草坪！</p>
      </header>

      {/* 主菜单 */}
      {phase === 'menu' && (
        <section className="wg-menu">
          <div className="wg-menu-art" aria-hidden="true">
            <img src={`${ASSET}/plants/peashooter/idle/idle_00.png`} alt="" />
            <img src={`${ASSET}/zombies/run/run_05.png`} alt="" />
          </div>
          <button type="button" className="wg-menu-btn" data-testid="wg-mode-solo" onClick={() => { setConfig({ ...DEFAULT_CONFIG, mode: 'solo' }); setPhase('setup') }}>
            <UserRound size={22} /> <span><b>单人生存</b><small>守住 5 波，挑战自己</small></span>
          </button>
          <button type="button" className="wg-menu-btn wg-menu-btn--duel" data-testid="wg-mode-duel" onClick={() => { setConfig({ ...DEFAULT_CONFIG, mode: 'duel' }); setPhase('setup') }}>
            <Swords size={22} /> <span><b>双人对战</b><small>同屏竞速，谁更快</small></span>
          </button>
          <p className="wg-credit">素材来自开源学习项目 h5-game-plantsVSzombies（MIT），仅供学习非商用 · Plants vs. Zombies 为 EA/PopCap 商标</p>
        </section>
      )}

      {/* 配置页 */}
      {phase === 'setup' && (
        <section className="wg-setup">
          <div className="wg-setup-card">
            <h2>{config.mode === 'duel' ? '⚔️ 双人对战' : '🌻 单人生存'}</h2>
            <div className="wg-config">
              <label>局时
                <select value={config.duration} onChange={(e) => setConfig({ ...config, duration: Number(e.target.value) })} data-testid="wg-cfg-duration">
                  <option value={2}>2 分钟（3 波）</option><option value={3}>3 分钟（4 波）</option><option value={5}>5 分钟（5 波）</option>
                </select>
              </label>
              <label>僵尸速度
                <select value={config.speed} onChange={(e) => setConfig({ ...config, speed: Number(e.target.value) })}>
                  <option value={0.7}>慢</option><option value={1}>标准</option><option value={1.4}>快</option>
                </select>
              </label>
              <label>守卫攻击力
                <select value={config.power} onChange={(e) => setConfig({ ...config, power: Number(e.target.value) })}>
                  <option value={0.7}>弱</option><option value={1}>标准</option><option value={1.4}>强</option>
                </select>
              </label>
              <label>答题形式
                <select value={config.answerMode} onChange={(e) => setConfig({ ...config, answerMode: e.target.value as AnswerMode })} data-testid="wg-cfg-answer">
                  <option value="choice">四选一（点选）</option><option value="spell">拼写（键盘输入）</option>
                </select>
              </label>
            </div>
            <div className="wg-rules">
              <p>✅ 点守卫卡 → 点草坪格 → 答对单词题就能种下</p>
              <p>☀️ 收集阳光种更多守卫；🍒 樱桃炸弹清场，🌰 坚果挡路</p>
            </div>
            <div className="wg-setup-actions">
              <button type="button" className="wg-start-btn" onClick={start}>开始守卫 →</button>
              <button type="button" className="wg-giveup-btn" onClick={() => setPhase('menu')}>返回</button>
            </div>
          </div>
        </section>
      )}

      {/* 双人对战视图 */}
      {phase === 'play' && config.mode === 'duel' && (
        <WordGuardDuelView pool={pool} testMode={testFast} onExit={onDuelExit} />
      )}

      {/* 战场（单人） */}
      {phase === 'play' && config.mode === 'solo' && w && (
        <section className="wg-play">
          <div className="wg-status" data-testid="wg-world">
            <span className="wg-lives">{'❤️'.repeat(w.lives)}{'🖤'.repeat(3 - w.lives)}</span>
            <span className="wg-sun"><Sun size={16} /> {w.sun}</span>
            <span className="wg-wave" data-testid="wg-wave">第 {waveOf(w)} / {w.totalWaves} 波</span>
            <span className="wg-score">击退 {w.kills}</span>
          </div>

          <div className="wg-field" data-testid="wg-field">
            <img src={`${ASSET}/background1.jpg`} className="wg-bg" alt="" />
            <div className="wg-grid">
              {Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => (
                <button type="button" key={`${r}-${c}`} className={`wg-cell${selected ? ' is-target' : ''}`}
                  data-testid="wg-cell" aria-label={`第 ${r + 1} 行第 ${c + 1} 格`}
                  style={cellStyle(r, c)} onClick={() => chooseCell(r, c)} />
              )))}
            </div>
            {w.mowers.map((m) => !m.used && (
              <img key={`m${m.row}`} src={`${ASSET}/car.png`} className="wg-mower" style={{ top: `${((m.row + 0.5) / ROWS) * 100}%` }} alt="" />
            ))}
            {w.plants.map((p) => (
              <span key={p.id} className="wg-entity" data-testid="wg-plant" style={entityStyle(p.x, p.row)}>
                <PlantSprite p={p} frame={frame} />
                {p.hp < p.maxHp && <span className="wg-hpbar"><i style={{ width: `${(p.hp / p.maxHp) * 100}%` }} /></span>}
              </span>
            ))}
            {w.enemies.map((e) => (
              <span key={e.id} className="wg-entity wg-entity--enemy" data-testid="wg-enemy" style={entityStyle(e.x, e.row)}>
                <EnemySprite e={e} frame={frame} />
                <span className="wg-hpbar"><i style={{ width: `${Math.max(0, (e.hp / e.maxHp) * 100)}%` }} /></span>
              </span>
            ))}
            {w.bullets.map((b) => (
              <img key={b.id} src={`${ASSET}/bullet.png`} className="wg-bullet" style={entityStyle(b.x, b.row)} alt="" />
            ))}
            {w.suns.map((s) => (
              <button type="button" key={s.id} className="wg-sun-drop" data-testid="wg-sun" aria-label="收集阳光"
                onClick={() => collect(s.id)} style={entityStyle(s.x, s.row)}>
                <img src={`${ASSET}/sun.gif`} alt="" />
              </button>
            ))}
          </div>

          {/* 植物卡（真实卡片图） */}
          <div className="wg-cards">
            {PLANT_KEYS.map((type) => {
              const spec = PLANTS[type]
              const affordable = canPlant(w, type)
              return (
                <button type="button" key={type} data-testid={`wg-card-${type}`}
                  className={`wg-card${selected === type ? ' is-selected' : ''}${!affordable ? ' is-disabled' : ''}`}
                  aria-pressed={selected === type} disabled={!affordable} onClick={() => chooseCard(type)}
                  title={spec.name}>
                  <img src={`${ASSET}/cards/${spec.card}`} alt="" />
                  <span className="wg-card-cost"><Sun size={12} /> {spec.cost}</span>
                </button>
              )
            })}
          </div>
          <p className="wg-hint">{selected ? `已选「${PLANTS[selected].name}」，点草坪空格放下` : '点一张守卫卡，再点草坪空格'}</p>
        </section>
      )}

      {/* 答题弹窗（暂停） */}
      {phase === 'play' && question && pending && (
        <div className="wg-quiz" data-testid="wg-quiz" role="dialog" aria-label="单词题">
          <div className="wg-quiz-card">
            <p className="wg-quiz-tag">📝 答对才能种下「{PLANTS[pending.type].name}」</p>
            <p className="wg-quiz-prompt">「<b>{question.zh}</b>」是哪个英文？</p>
            {config.answerMode === 'choice' ? (
              <div className="wg-options" role="group" aria-label="选择英文单词">
                {question.options.map((opt, i) => {
                  const showRight = quizPicked !== null && i === question.answer
                  const showWrong = quizWrong && pickedChoice === i && i !== question.answer
                  return (
                    <button type="button" key={opt} data-testid="wg-choice"
                      className={`wg-choice${showRight ? ' is-right' : ''}${showWrong ? ' is-wrong' : ''}`}
                      disabled={quizPicked !== null} onClick={() => pickChoice(i)}>{opt}</button>
                  )
                })}
              </div>
            ) : (
              <div className="wg-spell">
                <input data-testid="wg-spell-input" value={spellInput} onChange={(e) => setSpellInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitSpell() }} placeholder="输入英文单词后按 Enter" disabled={quizPicked !== null} />
                <button type="button" className="wg-retry-btn" onClick={submitSpell} disabled={quizPicked !== null}>确定</button>
              </div>
            )}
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

      {/* 结算 */}
      {phase === 'report' && (
        <section className="wg-result" data-testid="wg-result">
          {finalStatus === 'won' && <Confetti />}
          <div className="wg-result-card">
            <div className="wg-result-badge"><ShieldCheck size={32} strokeWidth={1.8} /></div>
            <h2>{finalStatus === 'won' ? '草坪守住啦！' : '再来一次吧！'}</h2>
            <p className="wg-result-stars" data-testid="wg-stars" aria-label={`获得 ${settledStars} 颗星`}>
              {'★'.repeat(settledStars)}{'☆'.repeat(5 - settledStars)}
            </p>
            <p className="wg-result-detail">答对 {w?.correctCount ?? 0} / {w?.answerCount ?? 0} 题 · 击退 {w?.kills ?? 0} 只僵尸</p>
            <div className="wg-result-actions">
              <button type="button" className="wg-start-btn" onClick={start}><RotateCcw size={18} /> 再玩一次</button>
              <button type="button" className="wg-giveup-btn" onClick={() => setPhase('menu')}>返回菜单</button>
              <Link to="/wrong" className="wg-result-link">去错题本看看 →</Link>
            </div>
          </div>
        </section>
      )}

      {/* 家长面板：学习统计 + 题库管理（孩子模式整块不在 DOM） */}
      {isParent && (
        <section className="wg-parent">
          <h2><BarChart3 size={18} /> 家长面板</h2>
          <div className="wg-parent-card">
            <h3>📊 学习统计</h3>
            <p>累计答题 {summary.total} 题 · 正确率 {Math.round(summary.rate * 100)}%</p>
            {summary.words.length > 0 ? (
              <ul className="wg-stat-list">
                {summary.words.slice(0, 10).map((s) => (
                  <li key={s.en} className={s.weak ? 'is-weak' : ''}>
                    <span>{s.zh} / {s.en}</span>
                    <span>{s.correct}/{s.total} · {Math.round(s.avgMs / 100) / 10}s {s.weak && '⚠️薄弱'}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="wg-muted">还没有答题记录</p>}
            {summary.total > 0 && <button type="button" className="wg-giveup-btn" onClick={clearWgStats}>清空统计</button>}
          </div>
          <div className="wg-parent-card">
            <h3><Database size={16} /> 题库管理</h3>
            <p className="wg-muted">自定义词条与课本词表混合出题。格式：[{"{ \"en\": \"cat\", \"zh\": \"猫\" }"}]</p>
            <BankManager onBankChange={() => setBankVersion((v) => v + 1)} />
          </div>
        </section>
      )}
    </div>
  )

  function BankManager({ onBankChange }: { onBankChange: () => void }) {
    const [text, setText] = useState('')
    const [msg, setMsg] = useState('')
    const [pendingWords, setPendingWords] = useState<BankWord[] | null>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const check = () => {
      const r = parseBank(text)
      setMsg(r.ok ? `解析到 ${r.words!.length} 个词条，点确认导入` : (r.error ?? '解析失败'))
      setPendingWords(r.ok ? r.words! : null)
    }
    const confirm = () => {
      if (!pendingWords) return
      writeCustomBank(pendingWords)
      setMsg(`已导入 ${pendingWords.length} 个词条`)
      setPendingWords(null); setText('')
      onBankChange()
    }
    return (
      <div className="wg-bank">
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="粘贴 JSON 题库数组" rows={3} data-testid="wg-bank-input" />
        <div className="wg-bank-actions">
          <button type="button" className="wg-retry-btn" onClick={check}>检查</button>
          <button type="button" className="wg-retry-btn" onClick={confirm} disabled={!pendingWords}>确认导入</button>
          <button type="button" className="wg-giveup-btn" onClick={() => { clearCustomBank(); setMsg('已清空'); onBankChange() }}>清空自定义题</button>
          <button type="button" className="wg-giveup-btn" onClick={() => fileRef.current?.click()}>导入 JSON 文件</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              if (f.size > 20 * 1024 * 1024) { setMsg('文件太大'); return }
              try { const t = await f.text(); setText(t); setMsg('文件已读取，点检查') } catch { setMsg('读取失败') }
              e.target.value = ''
            }} />
        </div>
        {msg && <p className="wg-bank-msg" role="status">{msg}</p>}
      </div>
    )
  }
}
