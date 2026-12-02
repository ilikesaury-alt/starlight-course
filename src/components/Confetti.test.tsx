// @vitest-environment jsdom
/**
 * Confetti（PACE · Echo 一次性庆祝）回归测试：
 *   ① 默认渲染确定性片数的彩纸，且 aria-hidden 不进无障碍树
 *   ② duration 后自行卸载，绝不常驻
 *   ③ prefers-reduced-motion 下不渲染任何装饰节点（内容不隐藏，结果卡本身照常）
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { cleanup, render } from '@testing-library/react'
import Confetti from './Confetti'

beforeAll(() => {
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  // jsdom 不实现 matchMedia，组件用可选链访问故运行时安全，测试里补一个默认实现
  if (!window.matchMedia) {
    window.matchMedia = ((q: string) =>
      ({
        matches: false,
        media: q,
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList) as typeof window.matchMedia
  }
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Confetti · 一次性庆祝', () => {
  it('渲染确定性数量的彩纸，且整体 aria-hidden', () => {
    const { container } = render(<Confetti pieces={12} />)
    const box = container.querySelector('.confetti-container')!
    expect(box).toBeTruthy()
    expect(box.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('.confetti-piece')).toHaveLength(12)
  })

  it('duration 后自行卸载，不常驻 DOM', () => {
    vi.useFakeTimers()
    const { container } = render(<Confetti duration={1000} pieces={6} />)
    expect(container.querySelector('.confetti-container')).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(container.querySelector('.confetti-container')).toBeNull()
  })

  it('prefers-reduced-motion 下不渲染装饰节点', () => {
    const matchMedia = vi
      .spyOn(window, 'matchMedia')
      .mockImplementation((q) => ({ matches: /reduced-motion/.test(q) } as MediaQueryList))
    const { container } = render(<Confetti />)
    expect(container.querySelector('.confetti-container')).toBeNull()
    matchMedia.mockRestore()
  })
})
