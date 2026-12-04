// @vitest-environment jsdom
/**
 * WordGuard iframe 桥接单测（P0 安全加固的回归钉子）。
 * 钉死四件事：
 *  ① onLoad 注入 WG_INIT 带 token/questions/cfg/replyTo，且 targetOrigin 是推导出的同源（非 '*'）；
 *  ② 子页正常 WG_ANSWER / WG_SETTLED / WG_SPEAK 被受理；
 *  ③ 伪造消息被丢弃：错 source / 错 origin / 错 token；
 *  ④ 加载超时（子页不发 WG_READY）触发 onLoadError。
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import WordGuardIframe from './WordGuardIframe'
import type { WordGuardQuestion } from '@/data/wordGuard'

vi.mock('@/utils/speakService', () => ({ speakText: vi.fn() }))
import { speakText } from '@/utils/speakService'

const speakMock = vi.mocked(speakText)

beforeAll(() => {
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
  cleanup()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.clearAllMocks()
})

const questions: WordGuardQuestion[] = [
  { en: 'cat', zh: '猫', emoji: '🐱', type: 'choice-en', options: ['cat', 'dog'], answer: 0 },
]

function setup() {
  const onAnswer = vi.fn()
  const onSettled = vi.fn()
  const onLoadError = vi.fn()
  const utils = render(
    <WordGuardIframe
      questions={questions}
      config={{ duration: 180, zspeed: 1, ppower: 1 }}
      onAnswer={onAnswer}
      onSettled={onSettled}
      onLoadError={onLoadError}
    />,
  )
  const iframe = utils.container.querySelector('iframe')!
  const win = iframe.contentWindow!
  const postSpy = vi.spyOn(win, 'postMessage')
  return { onAnswer, onSettled, onLoadError, iframe, win, postSpy }
}

/** iframe 的 origin = new URL(iframe.src, location.href).origin */
function iframeOrigin(iframe: HTMLIFrameElement): string {
  return new URL(iframe.src, location.href).origin
}

function deliver(win: Window, origin: string, data: unknown, source: MessageEventSource | null = win) {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }))
}

describe('WordGuardIframe · postMessage 桥接', () => {
  it('onLoad 注入 WG_INIT：带 replyTo/token，目标是推导 origin 而非 "*"', () => {
    const { iframe, win, postSpy } = setup()
    vi.spyOn(Date, 'now').mockReturnValue(12345)
    fireEvent.load(iframe)
    const origin = iframeOrigin(iframe)
    expect(postSpy).toHaveBeenCalledOnce()
    const [msg, target] = postSpy.mock.calls[0] as [Record<string, unknown>, string]
    expect(msg.type).toBe('WG_INIT')
    expect(msg.questions).toEqual(questions)
    expect(msg.replyTo).toBe(location.origin)
    expect(typeof msg.token).toBe('string')
    expect((msg.token as string).length).toBeGreaterThan(0)
    expect(target).toBe(origin)
    expect(target).not.toBe('*')
    void win
  })

  it('受理子页的 WG_ANSWER / WG_SETTLED / WG_SPEAK 与 WG_READY', () => {
    const { onAnswer, onSettled } = setup()
    const token = 'valid-token'
    const origin = location.origin
    // 先注入拿 token
    const iframe = document.querySelector('iframe') as HTMLIFrameElement
    const win = iframe.contentWindow!
    vi.spyOn(win, 'postMessage')
    vi.spyOn(Date, 'now').mockReturnValue(1)
    fireEvent.load(iframe)
    const sent = (win.postMessage as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as { token: string }
    const t = sent.token || token

    deliver(win, origin, { type: 'WG_READY', token: t })
    deliver(win, origin, { type: 'WG_ANSWER', token: t, payload: { en: 'cat', zh: '猫', correct: true, ms: 800 } })
    deliver(win, origin, { type: 'WG_SETTLED', token: t, payload: { win: true, kills: 3, correct: 4, total: 5 } })
    deliver(win, origin, { type: 'WG_SPEAK', token: t, text: 'cat' })

    expect(onAnswer).toHaveBeenCalledWith({ en: 'cat', zh: '猫', correct: true, ms: 800 })
    expect(onSettled).toHaveBeenCalledWith({ win: true, kills: 3, correct: 4, total: 5 })
    expect(speakMock).toHaveBeenCalledWith('cat', { lang: 'en', slow: true })
  })

  it('伪造消息被丢弃：错 source / 错 origin / 错 token', () => {
    const { win, onAnswer, onSettled } = setup()
    const iframe = document.querySelector('iframe') as HTMLIFrameElement
    vi.spyOn(win, 'postMessage')
    fireEvent.load(iframe)
    const t = (win.postMessage as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0].token as string
    const evil = { type: 'WG_SETTLED', token: t, payload: { win: true, kills: 0, correct: 5, total: 5 } }
    const answerEvil = { type: 'WG_ANSWER', token: t, payload: { en: 'evil', zh: '', correct: true, ms: 1 } }

    // 别的窗口（伪造 source）
    const otherWin = {} as MessageEventSource
    deliver(win, location.origin, evil, otherWin)
    expect(onSettled).not.toHaveBeenCalled()
    // 错 origin
    deliver(win, 'https://evil.example', evil)
    expect(onSettled).not.toHaveBeenCalled()
    // 错 token
    deliver(win, location.origin, { ...evil, token: 'wrong' })
    expect(onSettled).not.toHaveBeenCalled()
    // 正确来源但 payload 错 token 的答题也不受理
    deliver(win, location.origin, { ...answerEvil, token: 'wrong' })
    expect(onAnswer).not.toHaveBeenCalled()
    void iframe
  })

  it('子页不发 WG_READY：超时触发 onLoadError（加载兜底）', () => {
    vi.useFakeTimers()
    const { iframe, onLoadError } = setup()
    fireEvent.load(iframe)
    expect(onLoadError).not.toHaveBeenCalled()
    vi.advanceTimersByTime(10_000)
    expect(onLoadError).toHaveBeenCalledOnce()
  })

  it('收到 WG_READY 后撤掉看门狗：超时也不再报失败', () => {
    vi.useFakeTimers()
    const { iframe, onLoadError } = setup()
    fireEvent.load(iframe)
    const win = iframe.contentWindow!
    const t = (win.postMessage as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0].token as string
    deliver(win, location.origin, { type: 'WG_READY', token: t })
    vi.advanceTimersByTime(20_000)
    expect(onLoadError).not.toHaveBeenCalled()
  })
})
