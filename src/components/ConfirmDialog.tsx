// 儿童友好确认弹窗：替代原生 window.confirm。
// 大按钮 + emoji + 童语文案，降低低龄用户误触不可逆操作的概率。
// 用法：父组件维护 open 状态，onConfirm / onCancel 分别处理确定与取消。
// 键盘契约：Escape = 取消；打开时焦点进入弹层，Tab 只在两个按钮间循环，
// 关闭后焦点归还触发者 —— 否则 aria-modal=true 与实现不符，读屏用户会走到弹层背后。

import { useEffect, useRef } from 'react'

interface ConfirmDialogProps {
  open: boolean
  emoji?: string
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  /** 危险操作（清空/重置）用红色确认钮 */
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  emoji = '🤔',
  title,
  message,
  confirmText = '好的',
  cancelText = '先不啦',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const onCancelRef = useRef(onCancel)
  onCancelRef.current = onCancel

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancelRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const first = cancelRef.current
      const last = confirmRef.current
      if (!first || !last) return
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onCancel}>
      <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-emoji">{emoji}</div>
        <h2 className="confirm-title">{title}</h2>
        {message && <p className="confirm-message">{message}</p>}
        <div className="confirm-actions">
          <button ref={cancelRef} type="button" className="btn btn--soft" onClick={onCancel}>
            {cancelText}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={danger ? 'btn btn--danger' : 'btn btn--sun'}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
