// PACE · Echo 的一次性庆祝 moment：答对全对时下落的彩纸。
//
// 设计约束：
//   · 确定性布局（不用 Math.random）：24 片的角度/延迟/颜色由索引算出，
//     StrictMode 双渲染、重挂载都得到同一画面，e2e 也不会抖。
//   · 一次性：约 2.4s 后组件自行从 DOM 移除，绝不常驻、不循环。
//   · 尊重 reduced-motion：直接不渲染，内容依旧完整（结果卡本身在）。
//   · 纯装饰：pointer-events:none + aria-hidden，不挡结果卡上的任何按钮。

import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'

interface ConfettiProps {
  /** 动画总时长（ms），到点后卸载 */
  duration?: number
  /** 彩纸片数 */
  pieces?: number
}

const COLORS = ['var(--sun)', 'var(--leaf)', 'var(--rose)', 'var(--brand)', 'var(--coral)']

export default function Confetti({ duration = 2400, pieces = 24 }: ConfettiProps) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), duration)
    return () => clearTimeout(t)
  }, [duration])

  // reduced-motion：不播动画，也不必挂载装饰节点
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return null
  }
  if (!visible) return null

  return (
    <div className="confetti-container" aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => {
        // 黄金角散布 + 交错延迟，视觉上均匀又无规律；全部由索引确定
        const left = (i * 37.7) % 100
        const delay = ((i * 137) % 700) / 1000
        const drift = ((i % 5) - 2) * 18
        const color = COLORS[i % COLORS.length]
        const style = {
          left: `${left}%`,
          '--cf-delay': `${delay}s`,
          '--cf-drift': `${drift}px`,
          '--cf-color': color,
        } as CSSProperties
        return <span key={i} className="confetti-piece" style={style} />
      })}
    </div>
  )
}
