// 单词守卫战 /word-guard —— 基于完整开源 PVZ 游戏（pvz-edu）改造
// 游戏在 iframe 里独立运行（完整 PVZ 手感），React 侧负责：词库注入 + 数据回流 +
// 菜单/配置/结算/家长面板。薄桥见 WordGuardIframe.tsx。
// 接线：recordActivity('practice') → 周报；错词 addWrongWord(wordguard) → 错题本；
//      统计写独立 localStorage；结算 addStars(quizStars)；不进 SRS。
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, RotateCcw, ShieldCheck, Database, BarChart3,
} from 'lucide-react'
import { useCourseStore } from '@/store/useCourseStore'
import { useIsParent } from '@/hooks/useViewMode'
import { collectLessonWords, buildRound } from '@/data/wordGuard'
import { useSyncExternalStore } from 'react'
import {
  readCustomBank, parseBank, writeCustomBank, clearCustomBank, mergedPool, type BankWord,
} from '@/data/wordGuardBank'
import {
  getWgStatsSnapshot, subscribeWgStats, recordWgAnswer, clearWgStats, summarizeStats,
} from '@/data/wordGuardStats'
import { quizStars } from '@/utils/stars'
import WordGuardIframe from '@/components/WordGuardIframe'

type Phase = 'menu' | 'setup' | 'play' | 'report'
type AnswerMode = 'choice' | 'spell'
interface Config {
  duration: number
  zspeed: number
  ppower: number
  answerMode: AnswerMode
}
const DEFAULT_CONFIG: Config = { duration: 180, zspeed: 1, ppower: 1, answerMode: 'choice' }

export default function WordGuardPage() {
  const lessonCompleted = useCourseStore((s) => s.lessonCompleted)
  const recordActivity = useCourseStore((s) => s.recordActivity)
  const addWrongWord = useCourseStore((s) => s.addWrongWord)
  const addStars = useCourseStore((s) => s.addStars)
  const isParent = useIsParent()

  const [phase, setPhase] = useState<Phase>('menu')
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG)
  const [roundSeed, setRoundSeed] = useState(0)
  const [bankVersion, setBankVersion] = useState(0)
  const [settledStars, setSettledStars] = useState(0)
  const [result, setResult] = useState<{ win: boolean; kills: number; correct: number; total: number } | null>(null)

  const stats = useSyncExternalStore(subscribeWgStats, getWgStatsSnapshot, getWgStatsSnapshot)
  const summary = useMemo(() => summarizeStats(stats), [stats])
  const customBank = readCustomBank()
  const pool = useMemo(
    () => mergedPool(collectLessonWords(lessonCompleted), customBank),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessonCompleted, bankVersion],
  )
  // 一局固定 40 题（游戏循环复用），seed 每局变化 → 题目不同
  const questions = useMemo(() => buildRound(pool, roundSeed || Date.now(), 40), [pool, roundSeed])

  const start = () => {
    setRoundSeed(Date.now())
    setResult(null)
    setSettledStars(0)
    setPhase('play')
  }

  /** 游戏内答一道题回流：统计 + 错题 + 周报 */
  const handleAnswer = useCallback((a: { en: string; zh: string; correct: boolean; ms: number }) => {
    if (!a.en) return
    recordActivity('practice', 'wordguard')
    recordWgAnswer({
      en: a.en, zh: a.zh, correct: a.correct, ms: a.ms, mode: 'solo', at: Date.now(),
    })
    if (!a.correct) {
      addWrongWord({
        en: a.en, zh: a.zh, emoji: '🔤', from: '单词守卫战', module: 'wordguard',
      })
    }
  }, [recordActivity, addWrongWord])

  /** 游戏结算回流：加星 + 显示结算 */
  const handleSettled = useCallback((r: { win: boolean; kills: number; correct: number; total: number }) => {
    const stars = quizStars(r.correct, r.total)
    setSettledStars(stars)
    setResult(r)
    addStars(stars)
    setPhase('report')
  }, [addStars])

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
            <img src="/pvz-edu/images/plants/peashooter/idle/idle_00.png" alt="" />
            <img src="/pvz-edu/images/zombies/run/run_05.png" alt="" />
          </div>
          <button type="button" className="wg-menu-btn" data-testid="wg-mode-solo" onClick={() => setPhase('setup')}>
            <ShieldCheck size={22} /> <span><b>开始守卫</b><small>答对课本单词，种下守卫守住草坪</small></span>
          </button>
          <p className="wg-credit">
            游戏基于 ThinHeader/pvz-edu（CC BY-NC-SA 4.0）与 yangyunhe369/h5-game-plantsVSzombies（MIT）。
            Plants vs. Zombies 为 EA/PopCap 商标，素材仅供学习非商用。
          </p>
        </section>
      )}

      {/* 配置页 */}
      {phase === 'setup' && (
        <section className="wg-setup">
          <div className="wg-setup-card">
            <h2>🌻 守卫草坪</h2>
            <div className="wg-config">
              <label>局时
                <select value={config.duration} onChange={(e) => setConfig({ ...config, duration: Number(e.target.value) })} data-testid="wg-cfg-duration">
                  <option value={120}>2 分钟</option><option value={180}>3 分钟</option><option value={300}>5 分钟</option>
                </select>
              </label>
              <label>僵尸速度
                <select value={config.zspeed} onChange={(e) => setConfig({ ...config, zspeed: Number(e.target.value) })}>
                  <option value={0.7}>慢</option><option value={1}>标准</option><option value={1.4}>快</option>
                </select>
              </label>
              <label>守卫攻击力
                <select value={config.ppower} onChange={(e) => setConfig({ ...config, ppower: Number(e.target.value) })}>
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
              <p>✅ 先收阳光，点守卫卡片，再点草坪空格</p>
              <p>📝 答对单词题才能种下守卫（答题时游戏暂停）</p>
            </div>
            <div className="wg-setup-actions">
              <button type="button" className="wg-start-btn" onClick={start}>开始守卫 →</button>
              <button type="button" className="wg-giveup-btn" onClick={() => setPhase('menu')}>返回</button>
            </div>
          </div>
        </section>
      )}

      {/* 游戏（iframe 内嵌完整 PVZ 游戏） */}
      {phase === 'play' && (
        <section className="wg-play">
          <WordGuardIframe
            key={roundSeed}
            questions={questions}
            config={{ duration: config.duration, zspeed: config.zspeed, ppower: config.ppower, answerMode: config.answerMode }}
            onAnswer={handleAnswer}
            onSettled={handleSettled}
          />
        </section>
      )}

      {/* 结算 */}
      {phase === 'report' && result && (
        <section className="wg-result" data-testid="wg-result">
          <div className="wg-result-card">
            <div className="wg-result-badge"><ShieldCheck size={32} strokeWidth={1.8} /></div>
            <h2>{result.win ? '草坪守住啦！' : '再来一次吧！'}</h2>
            <p className="wg-result-stars" data-testid="wg-stars" aria-label={`获得 ${settledStars} 颗星`}>
              {'★'.repeat(settledStars)}{'☆'.repeat(5 - settledStars)}
            </p>
            <p className="wg-result-detail">答对 {result.correct} / {result.total} 题 · 击退 {result.kills} 只僵尸</p>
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
        </div>
        {msg && <p className="wg-bank-msg" role="status">{msg}</p>}
      </div>
    )
  }
}
