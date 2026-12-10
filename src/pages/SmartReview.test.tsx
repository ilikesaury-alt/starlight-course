// @vitest-environment jsdom
// SmartReview 两个高风险分支的回归测试：
//   ① 句子框架卡能被调度并渲染成「说出整句」卡片（旧实现播了却到不了）
//   ② 词表懒加载后卡片**立即可用**，不再等 8 秒 metaReady 门控；
//      词表未到时中文由 bookDict 兜底，翻面/作答按钮照常可点。

import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SmartReview from './SmartReview'
import { useCourseStore } from '@/store/useCourseStore'
import { STARLIGHT_FRAMES, frameCardKey } from '@/data/sentenceFrame'

beforeAll(() => {
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

beforeEach(() => {
  localStorage.clear()
  useCourseStore.getState().resetAll()
})

afterEach(cleanup)

/** 只播种一张句子卡 + 一个单词卡，让句子卡「有资格」进队列 */
function seedSentenceCardOnly() {
  const s = useCourseStore.getState()
  s.seedSentenceFrames([STARLIGHT_FRAMES[0]], 'starlight')
  s.seedCards(['doll'], 'starlight')
}

const renderReview = () =>
  render(
    <MemoryRouter>
      <SmartReview />
    </MemoryRouter>,
  )

/** 卡片同步渲染；这里只等异步 effect 落地，不再等已被删除的加载态。 */
async function waitForCard() {
  await waitFor(() => expect(document.querySelector('.smart-card')).toBeTruthy())
}

describe('SmartReview 句子框架卡分支', () => {
  it('队列里有句子卡时不显示空状态，进入复习会话', async () => {
    seedSentenceCardOnly()
    renderReview()
    await waitForCard()
    expect(screen.queryByText('正在准备复习内容…')).toBeNull()
    expect(screen.queryByText('今天没有需要复习的单词')).toBeNull()
    expect(screen.getByText(/第 1 \/ \d+ 张/)).toBeTruthy()
  })

  it('句子卡渲染成「说出整句」卡片（含中文提示与跟读器）', async () => {
    seedSentenceCardOnly()
    renderReview()
    await waitForCard()

    const frame = STARLIGHT_FRAMES[0]
    // 句型骨架：空位显示为（ ），而不是直接泄露答案
    expect(screen.getByText('📍 句型框架 · 说出整句')).toBeTruthy()
    expect(screen.getByText(`💡 ${frame.zh}`)).toBeTruthy()
    // 跟读器已挂载（原句为填好答案后的完整句）
    const answer = frame.blanks[0].options[frame.blanks[0].answer]
    expect(document.querySelector('.sr-sentence')?.textContent).toContain(answer)
  })

  it('句子卡不展示单词卡的「翻面回忆」交互', async () => {
    seedSentenceCardOnly()
    renderReview()
    await waitForCard()
    expect(screen.queryByRole('button', { name: /想想.*然后翻面/ })).toBeNull()
  })

  it('回归：句型卡上「记得/忘了」始终可点（否则无麦孩子会卡死）', async () => {
    // 句型卡没有「翻面」环节，若按钮沿用 revealed 门控就永远 disabled。
    seedSentenceCardOnly()
    renderReview()
    await waitForCard()
    expect(screen.queryByRole('button', { name: /翻面/ })).toBeNull()
    expect(screen.getByRole('button', { name: /记得/ }).hasAttribute('disabled')).toBe(false)
    expect(screen.getByRole('button', { name: /忘了/ }).hasAttribute('disabled')).toBe(false)
  })

  it('单词卡仍走原有的「翻面 → 记得/忘了」流程（回归保护）', async () => {
    useCourseStore.getState().seedCards(['doll'], 'starlight')
    renderReview()
    await waitForCard()
    expect(screen.getByRole('button', { name: /翻面/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /记得/ }).hasAttribute('disabled')).toBe(true)
  })

  it('句子卡 key 与单词卡不冲突（frame: 前缀）', () => {
    const key = frameCardKey(STARLIGHT_FRAMES[0])
    expect(key.startsWith('frame:')).toBe(true)
    expect(useCourseStore.getState().srsCards[key]).toBeUndefined()
    seedSentenceCardOnly()
    const cards = useCourseStore.getState().srsCards
    expect(cards[key].kind).toBe('sentence')
    expect(cards.doll.kind).toBeUndefined()
  })
})

describe('SmartReview 词表懒加载', () => {
  it('词表未就绪也立即可用：没有加载态，卡片与翻面按钮同步出现', () => {
    useCourseStore.getState().seedCards(['doll'], 'starlight')
    renderReview()
    expect(screen.queryByText('正在准备复习内容…')).toBeNull()
    expect(document.querySelector('.smart-card')).toBeTruthy()
    expect(screen.getByRole('button', { name: /翻面/ })).toBeTruthy()
  })

  it('词表缺失的旧卡也能翻面看到中文（词典兜底，不是空白）', async () => {
    // 历史遗留词不在任何模块词表里：旧实现会渲染空白中文，孩子无法判断对错。
    useCourseStore.getState().seedCards(['doll'], 'starlight')
    renderReview()
    await waitForCard()
    const reveal = screen.getByRole('button', { name: /翻面/ })
    fireEvent.click(reveal)
    const zh = document.querySelector('.fc-zh')?.textContent ?? ''
    expect(zh.trim().length).toBeGreaterThan(0)
  })
})
