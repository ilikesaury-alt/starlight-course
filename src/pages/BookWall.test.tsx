// @vitest-environment jsdom
// 绘本桥梁书馆的三态契约（PACE §3.1）回归测试：
//   可读卡 = <a> + 「→」箭头；准备中卡 = <div aria-disabled> 且不可点、无箭头。
// 这两条是 e2e（tests/book-wall.spec.ts）之外的结构层钉子，
// 防止将来改卡片样式时把可点性语义改没了。

import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BookWall from './BookWall'
import { BOOK_SERIES } from '@/data/bookWall'

beforeAll(() => {
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(cleanup)

const renderPage = () =>
  render(
    <MemoryRouter>
      <BookWall />
    </MemoryRouter>,
  )

describe('书馆三态契约', () => {
  it('可读系列渲染成 <a> 且带「→」箭头', () => {
    const available = BOOK_SERIES.find((s) => s.available)!
    const { container } = renderPage()
    const card = container.querySelector(`[data-testid="bw-series-${available.slug}"]`)!
    expect(card.tagName).toBe('A')
    expect(card.querySelector('.module-arrow')?.textContent).toBe('→')
  })

  it('准备中系列渲染成灰态 <div aria-disabled>，且没有箭头', () => {
    const preparing = BOOK_SERIES.find((s) => !s.available)!
    const { container } = renderPage()
    const card = container.querySelector(`[data-testid="bw-series-${preparing.slug}"]`)!
    expect(card.tagName).toBe('DIV')
    expect(card.getAttribute('aria-disabled')).toBe('true')
    expect(card.querySelector('.module-arrow')).toBeNull()
  })
})
