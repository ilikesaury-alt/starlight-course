// 单词守卫战 /word-guard
// 独立游戏化练习：看中文选英文，答对种守卫击退迷糊怪，答错敌人前进一格。
// 接线：每题 recordActivity('practice') → 周报；错词 addWrongWord(module='wordguard') → 错题本；
//      结算 addStars(quizStars)。刻意不调 recordReview —— 不进 SRS 复习队列。
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, RotateCcw, ShieldCheck } from 'lucide-react'
import { useCourseStore } from '@/store/useCourseStore'
import { collectLessonWords, buildRound } from '@/data/wordGuard'
import { quizStars } from '@/utils/stars'
import SpeakButton from '@/components/SpeakButton'
import Confetti from '@/components/Confetti'

type Phase = 'setup' | 'play' | 'report'

export default function WordGuardPage() {
  const lessonCompleted = useCourseStore((s) => s.lessonCompleted)
  const recordActivity = useCourseStore((s) => s.recordActivity)
  const addWrongWord = useCourseStore((s) => s.addWrongWord)
  const addStars = useCourseStore((s) => s.addStars)

  const [seed, setSeed] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('setup')
  const [cursor, setCursor] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [energy, setEnergy] = useState(3)
  const [picked, setPicked] = useState<number | null>(null)
  const [answered, setAnswered] = useState(false)
  const [enemyStep, setEnemyStep] = useState(0)
  const [planted, setPlanted] = useState(0)

  const questions = useMemo(
    () => buildRound(collectLessonWords(lessonCompleted), seed, 10),
    [lessonCompleted, seed],
  )
  const q = questions[cursor]
  const total = questions.length
  const isCorrect = picked !== null && picked === q?.answer

  const start = () => {
    setSeed(Date.now())
    setCursor(0)
    setCorrectCount(0)
    setEnergy(3)
    setPicked(null)
    setAnswered(false)
    setEnemyStep(0)
    setPlanted(0)
    setPhase('play')
  }

  const pick = (i: number) => {
    if (answered || !q) return
    setPicked(i)
    setAnswered(true)
    recordActivity('practice', 'wordguard')
    if (i === q.answer) {
      setCorrectCount((n) => n + 1)
      setPlanted((n) => n + 1)
      setEnemyStep(0)
    } else {
      setEnergy((n) => Math.max(0, n - 1))
      setEnemyStep((n) => Math.min(3, n + 1))
      addWrongWord({
        en: q.en,
        zh: q.zh,
        emoji: q.emoji,
        from: '单词守卫战',
        module: 'wordguard',
      })
    }
  }

  const next = () => {
    if (cursor + 1 >= total) {
      addStars(quizStars(correctCount, total))
      setPhase('report')
      return
    }
    setCursor((n) => n + 1)
    setPicked(null)
    setAnswered(false)
    setEnemyStep(0)
  }

  const stars = quizStars(correctCount, total)

  return (
    <div className="word-guard wg-sheet">
      <header className="wg-head">
        <Link to="/" className="wg-back" aria-label="返回首页">
          <ArrowLeft size={20} strokeWidth={1.9} /> 返回首页
        </Link>
        <h1 className="wg-title">🛡️ 单词守卫战</h1>
        <p className="wg-sub">看中文，选出英文——种下守卫，击退迷糊怪！</p>
      </header>

      {phase === 'setup' && (
        <section className="wg-setup">
          <div className="wg-setup-card">
            <div className="wg-setup-emoji" aria-hidden="true">🌻👾</div>
            <p>迷糊怪正朝单词星球飞来。读一读中文，选对英文就能种下守卫把它赶走！</p>
            <ul className="wg-rules">
              <li>✅ 答对：种下一株守卫，迷糊怪后退</li>
              <li>💪 答错：显示正确答案，迷糊怪前进一格</li>
              <li>🌟 一共 10 关，答得越好星星越多</li>
            </ul>
            <button type="button" className="wg-start-btn" onClick={start}>
              开始守卫 <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}

      {phase === 'play' && q && (
        <section className="wg-play">
          <div className="wg-status">
            <span className="wg-progress" data-testid="wg-progress">第 {cursor + 1} / {total} 关</span>
            <span className="wg-energy" aria-label={`剩余能量 ${energy}`}>
              能量 {'❤️'.repeat(energy)}{'🖤'.repeat(3 - energy)}
            </span>
            <span className="wg-score">已种下 {planted} 株守卫</span>
          </div>

          <div className="wg-battle" aria-hidden="true">
            <div className="wg-lanes">
              {[0, 1, 2].map((lane) => (
                <div className="wg-lane" key={lane}>
                  <span className="wg-guard">🌱</span>
                  <span className="wg-grass" />
                  {lane === 1 && (
                    <span
                      className={`wg-enemy wg-enemy--step${answered && !isCorrect ? enemyStep : 0}${answered && isCorrect ? ' is-defeated' : ''}`}
                    >
                      {answered && isCorrect ? q.emoji : '👾'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="wg-task">
            <div className="wg-prompt">
              <span className="wg-prompt-label">哪个是</span>
              <span className="wg-prompt-zh" data-testid="wg-enemy">{q.zh}</span>
              <span className="wg-prompt-label">？</span>
            </div>
            <div className="wg-options" role="group" aria-label="选择英文单词">
              {q.options.map((opt, i) => {
                const chosen = picked === i
                const showRight = answered && i === q.answer
                const showWrong = answered && chosen && i !== q.answer
                return (
                  <button
                    type="button"
                    key={opt}
                    data-testid="wg-choice"
                    className={`wg-choice${showRight ? ' is-right' : ''}${showWrong ? ' is-wrong' : ''}`}
                    disabled={answered}
                    onClick={() => pick(i)}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          </div>

          {answered && (
            <div
              className={`wg-feedback${isCorrect ? ' is-correct' : ' is-wrong'}`}
              data-testid="wg-feedback"
              role="status"
            >
              <div className="wg-feedback-main">
                <span aria-hidden="true">{isCorrect ? '🎉' : '💪'}</span>
                <strong>{isCorrect ? '答对啦，守卫出击！' : `再记一记：${q.zh} 是 ${q.en}`}</strong>
                {isCorrect && <SpeakButton text={q.en} />}
              </div>
              <button type="button" className="wg-next-btn" data-testid="wg-next" onClick={next}>
                {cursor + 1 >= total ? '看看成绩' : '下一关'} <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </section>
      )}

      {phase === 'report' && (
        <section className="wg-result" data-testid="wg-result">
          {correctCount === total && <Confetti />}
          <div className="wg-result-card">
            <div className="wg-result-badge">
              <ShieldCheck size={32} strokeWidth={1.8} />
            </div>
            <h2>{correctCount === total ? '完美守卫！' : '守卫得不错！'}</h2>
            <p className="wg-result-stars" data-testid="wg-stars" aria-label={`获得 ${stars} 颗星`}>
              {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
            </p>
            <p className="wg-result-detail">
              10 关里答对 <strong>{correctCount}</strong> 关
              {correctCount < total && ' · 错词已收进错题本，可以去复习啦'}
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
