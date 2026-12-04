// 单词守卫战 · iframe ↔ 原生 PVZ 游戏桥接（薄桥）
// 游戏在 iframe 里独立运行（完整 PVZ 手感），本组件做四件事：
//   1) 加载后 postMessage WG_INIT 注入课本词库与配置
//   2) 收 WG_ANSWER → 统计/错题本/周报
//   3) 收 WG_SETTLED → 结算回调
//   4) 收 WG_SPEAK → 用项目统一 TTS 链朗读听音题（游戏内无音源）
// 安全（P0）：postMessage 不再用裸 '*'。
//   · 父→子：目标 origin 由 iframe.src 推导；file:// 的不透明源用 '/'（同源）发送。
//   · 子→父：校验 e.source === iframe.contentWindow 且 e.origin === 推导 origin，再比 token。
//   · WG_INIT 携带 replyTo 告诉子页面回信时用哪个 targetOrigin（file:// 下退 '*'）。
// 任一校验失败即丢弃，杜绝任意窗口伪造 WG_SETTLED 加星 / WG_ANSWER 污染错题本。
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
  /** iframe 加载失败 / 超时（父页据此显示兜底与重试） */
  onLoadError?: () => void
}

/**
 * iframe 的 origin。同源相对路径 → 父页 origin（dev / GH Pages）；
 * Electron file:// → 不透明源 'null'（new URL 与 e.origin 都返回该字符串）。
 */
function wgOrigin(iframe: HTMLIFrameElement | null): string {
  if (!iframe) return 'null'
  try {
    return new URL(iframe.src, location.href).origin
  } catch {
    return 'null'
  }
}

function newToken(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `wg-${Date.now()}-${Math.floor(Math.random() * 1e9)}`
  }
}

const READY_TIMEOUT_MS = 10_000

export default function WordGuardIframe({ questions, config, onAnswer, onSettled, onLoadError }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const tokenRef = useRef('')
  const readyRef = useRef(false)   // 已发出 WG_INIT
  const ackRef = useRef(false)     // 已收到子页 WG_READY
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // 回调放 ref，避免 message effect 依赖它们反复重挂
  const onAnswerRef = useRef(onAnswer)
  const onSettledRef = useRef(onSettled)
  const onLoadErrorRef = useRef(onLoadError)
  useEffect(() => { onAnswerRef.current = onAnswer }, [onAnswer])
  useEffect(() => { onSettledRef.current = onSettled }, [onSettled])
  useEffect(() => { onLoadErrorRef.current = onLoadError }, [onLoadError])

  // 卸载时清掉看门狗，避免父页已切走还回调
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  // token 只生成一次
  if (!tokenRef.current) {
    tokenRef.current = newToken()
  }

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e?.data
      if (!d || typeof d !== 'object') return
      // 三道校验：来源窗口 + origin + token，任一不符即丢弃。
      // 只比 token 不够：任意窗口都能读到 token 后伪造结算加星。
      if (e.source !== iframeRef.current?.contentWindow) return
      if (e.origin !== wgOrigin(iframeRef.current)) return
      if (d.token !== tokenRef.current) return
      if (d.type === 'WG_READY') {
        // 子页确认收到 WG_INIT 并开局成功：撤掉加载看门狗
        ackRef.current = true
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
        return
      }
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
    const iframe = iframeRef.current
    const win = iframe?.contentWindow
    if (!win) return
    const origin = wgOrigin(iframe)
    // file:// 的不透明源不能作为 targetOrigin，用 '/'（与发送方同源）代替；
    // 同时告诉子页面回信用 '*'（file:// 下子页也拿不到具体源）。
    const target = origin === 'null' ? '/' : origin
    const replyTo = location.origin === 'null' ? '*' : location.origin
    win.postMessage({
      type: 'WG_INIT',
      token: tokenRef.current,
      questions,
      cfg: config ?? {},
      replyTo,
    }, target)
    // 看门狗：route abort / 脚本 404 / 初始化异常时子页不会回 WG_READY，
    // 超时就通知父页显示兜底。游戏本身仍可玩，只是回流桥不可用。
    timerRef.current = setTimeout(() => {
      if (!ackRef.current) onLoadErrorRef.current?.()
    }, READY_TIMEOUT_MS)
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
