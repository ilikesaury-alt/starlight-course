// @vitest-environment jsdom
// 破坏性操作的最后一道门："取消"路径绝不能误触发确认。
// 钉死：关闭时不渲染、取消/遮罩/内部点击的分流、danger 样式、确认只触发一次。

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ConfirmDialog from './ConfirmDialog'

afterEach(cleanup)

const setup = (overrides: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) => {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  const props = {
    open: true,
    title: '确认重置全部数据？',
    message: '学习进度会被清空',
    onConfirm,
    onCancel,
    ...overrides,
  }
  const view = render(<ConfirmDialog {...props} />)
  return {
    container: view.container,
    rerender: (next: Partial<React.ComponentProps<typeof ConfirmDialog>>) =>
      view.rerender(<ConfirmDialog {...props} {...next} />),
    onConfirm,
    onCancel,
  }
}

describe('ConfirmDialog 确认分流', () => {
  it('open=false 时连 DOM 都没有（孩子模式不能靠 CSS 藏按钮）', () => {
    const { container } = setup({ open: false })
    expect(container.innerHTML).toBe('')
  })

  it('取消按钮只取消，绝不确认', () => {
    const { onConfirm, onCancel } = setup()
    fireEvent.click(screen.getByRole('button', { name: '先不啦' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('确认按钮只确认，绝不取消', () => {
    const { onConfirm, onCancel } = setup({ confirmText: '确认重置' })
    fireEvent.click(screen.getByRole('button', { name: '确认重置' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('点遮罩等于取消；点弹层内部不冒泡（否则一按确认会先取消再确认）', () => {
    const { container, onConfirm, onCancel } = setup()
    const overlay = container.querySelector('.confirm-overlay') as HTMLElement
    const dialog = container.querySelector('.confirm-dialog') as HTMLElement
    fireEvent.click(dialog)
    expect(onCancel).not.toHaveBeenCalled()
    fireEvent.click(overlay)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('danger 只改确认按钮外观，不改分流', () => {
    const { onConfirm, onCancel } = setup({ danger: true })
    const confirm = screen.getByRole('button', { name: '好的' })
    expect(confirm.className).toContain('btn--danger')
    fireEvent.click(confirm)
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('是 aria-modal 对话框，标题可被读屏取到', () => {
    const { container } = setup()
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-label')).toBe('确认重置全部数据？')
  })
})

describe('ConfirmDialog 键盘与焦点', () => {
  it('Escape 只取消，绝不确认', () => {
    const { onConfirm, onCancel } = setup()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('打开时焦点进入弹层（取消按钮），不是留在背后的触发按钮', () => {
    setup()
    const cancel = screen.getByRole('button', { name: '先不啦' })
    expect(document.activeElement).toBe(cancel)
  })

  it('Tab 从最后一个按钮回到第一个，焦点不会跑到弹层背后', () => {
    setup()
    const cancel = screen.getByRole('button', { name: '先不啦' })
    const confirm = screen.getByRole('button', { name: '好的' })
    confirm.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(cancel)
  })

  it('关闭后焦点归还触发者（键盘用户不会丢失位置）', () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const { rerender } = setup()
    expect(document.activeElement).not.toBe(trigger)
    rerender({ open: false })
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })
})
