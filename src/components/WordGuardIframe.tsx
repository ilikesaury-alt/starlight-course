// 单词守卫战 · iframe ↔ 原生 PVZ 游戏桥接（薄桥）
// 游戏在 iframe 里独立运行（完整 PVZ 手感），本组件做四件事：
//   1) 加载后 postMessage WG_INIT 注入课本词库与配置
//   2) 收 WG_ANSWER → 统计/错题本/周报
//   3) 收 WG_SETTLED → 结算回调
//   4) 收 WG_SPEAK → 用项目统一 TTS 链朗读听音题（游戏内无音源）
// origin 用 '*' + 随机 token 校验（Electron file:// 下 origin 为 null）。
import { useEffect, useRef } from 'react'
import type { WordGuardQuestion } from '@/data/wordGuard'
import { speakText } from '@/utils/speakService'

interface WgConfig {
  duration?: number
  zspeed?: number
  ppower?: number
  answerMode?: 'choice' | 'spell'
}

interface Props {
  questions: WordGuardQuestion[]
  config?: WgConfig
  /** 每次答题：en/zh/正确/用时 */
  onAnswer: (a: { en: string; zh: string; correct: boolean; ms: number }) => void
  /** 结算 */
  onSettled: (r: { win: boolean; kills: number; correct: number; total: number }) => void
}

export default function WordGuardIframe({ questions, config, onAnswer, onSettled }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const tokenRef = useRef('')
  const readyRef = useRef(false)
  // 回调放 ref，避免 message effect 依赖它们反复重挂
  const onAnswerRef = useRef(onAnswer)
  const onSettledRef = useRef(onSettled)
  useEffect(() => { onAnswerRef.current = onAnswer }, [onAnswer])
  useEffect(() => { onSettledRef.current = onSettled }, [onSettled])

  // token 只生成一次
  if (!tokenRef.current) {
    tokenRef.current = `wg-${Date.now()}-${Math.floor(Math.random() * 1e9)}`
  }

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e?.data
      if (!d || typeof d !== 'object') return
      if (d.token !== tokenRef.current) return // token 不匹配一律忽略
      if (d.type === 'WG_ANSWER' && d.payload) {
        const p = d.payload
        onAnswerRef.current({
          en: String(p.en || ''), zh: String(p.zh || ''),
          correct: !!p.correct, ms: Number(p.ms) || 0,
        })
      } else if (d.type === 'WG_SETTLED' && d.payload) {
        const p = d.payload
        onSettledRef.current({
          win: !!p.win, kills: Number(p.kills) || 0,
          correct: Number(p.correct) || 0, total: Number(p.total) || 0,
        })
      } else if (d.type === 'WG_SPEAK' && d.text) {
        // 听音题：用项目统一兜底链发音（慢速，适合儿童）
        speakText(String(d.text), { lang: 'en', slow: true })
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const sendInit = () => {
    if (readyRef.current) return
    readyRef.current = true
    const win = iframeRef.current?.contentWindow
    if (!win) return
    win.postMessage({
      type: 'WG_INIT',
      token: tokenRef.current,
      questions,
      cfg: config ?? {},
    }, '*')
  }

  return (
    <div className="wg-iframe-wrap" data-testid="wg-game-frame">
      <iframe
        ref={iframeRef}
        src="pvz-edu/index.html"
        title="单词守卫战游戏"
        className="wg-iframe"
        onLoad={sendInit}
        allow="fullscreen"
      />
    </div>
  )
}
