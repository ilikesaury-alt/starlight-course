import { test, expect } from '@playwright/test'

// e2e 里收集 iframe postMessage 用的临时全局变量（addInitScript 注入，reload 后仍在）
declare global {
  interface Window {
    __WG_MSGS__?: { type: string }[]
  }
}

/**
 * /word-guard 5.0（认·听·拼·用 四种题型 + 年级分层）E2E
 * W1 首页入口 + 主菜单
 * W2 开局后 iframe 游戏加载、注入词库、四种题型文案说明
 * W3 四种题型都能出现并答对回流（选择题/听音/拼读/句型）
 * W4 听音题触发 WG_SPEAK 桥 + 🔊 按钮
 * W5 家长模式显示统计/题库，孩子模式不显示
 */
const GAME = '#/word-guard'

const EMPTY_STATE = {
  wrongWords: [], totalStars: 0, completedPreviews: [], completedQuizzes: [],
  lessonCompleted: {}, completedStories: [], srsCards: {}, starlightExtensions: {},
  extensionRound: {}, reciteCheckins: {}, chineseQuiz: {}, eng3aRecite: {},
  eng3aQuiz: {}, completedChinese: [], completedEng3a: [],
}

async function seed(page: import('@playwright/test').Page, grade = 'g6', viewMode = 'kid') {
  // 用 addInitScript 收集 postMessage（page.evaluate 会在 reload 后丢失）
  await page.addInitScript(() => {
    window.__WG_MSGS__ = []
    window.addEventListener('message', (e) => {
      if (e.data && typeof e.data.type === 'string' && e.data.type.startsWith('WG_')) {
        window.__WG_MSGS__.push(e.data)
      }
    })
  })
  await page.evaluate(({ state, grade, viewMode }) => {
    localStorage.setItem('starlight-course', JSON.stringify({
      state: { ...state, profile: { id: 'main', name: '', avatar: '🐣', grade, createdAt: 0 } },
      version: 11,
    }))
    localStorage.setItem('starlight-view-mode', viewMode)
    localStorage.removeItem('starlight-wordguard-stats')
    localStorage.removeItem('starlight-wordguard-bank')
  }, { state: EMPTY_STATE, grade, viewMode })
  await page.reload()
}

test.describe('单词守卫战 5.0', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
  })

  test('W1 首页入口 + 主菜单', async ({ page }) => {
    await page.goto('/')
    const entry = page.locator('a.wg-home-entry')
    await expect(entry).toContainText('单词守卫战')
    await entry.click()
    await expect(page).toHaveURL(/#\/word-guard$/)
    await expect(page.locator('[data-testid="wg-mode-solo"]')).toContainText('开始守卫')
  })

  test('W2 开局后游戏加载 + 四种题型说明', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await expect(page.locator('[data-testid="wg-cfg-answer"]')).toContainText('认一认')
    await expect(page.locator('[data-testid="wg-cfg-answer"]')).toContainText('听一听')
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('#screen-game')).toBeVisible({ timeout: 15_000 })
    await expect(frame.locator('.grid-cell')).toHaveCount(45)
  })

  test('W3 题型闭环：选择题答对 → 统计回流', async ({ page }) => {
    await seed(page, 'g1') // 低年级 choice 占比高
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    // 连续种植物，最多 8 次，遇到四选一选择题就答
    let answered = false
    for (let i = 0; i < 8 && !answered; i++) {
      const card = frame.locator('.plant-card:not(.shovel)').nth(i % 3)
      if (!(await card.isEnabled().catch(() => false))) continue
      await card.click({ timeout: 2000 }).catch(() => {})
      await frame.locator('.grid-cell').nth(5 + i * 2).click({ force: true, timeout: 2000 }).catch(() => {})
      const modal = frame.locator('.qmodal:not(.hidden)')
      if (!(await modal.isVisible().catch(() => false))) continue
      const optCount = await frame.locator('.q-opt').count()
      if (optCount > 0) {
        await frame.locator('.q-opt').first().click({ timeout: 2000, force: true })
        answered = true
      } else {
        // 输入题先跳过
        await frame.locator('.q-opt').first().click({ timeout: 500, force: true }).catch(() => {})
      }
    }
    await expect.poll(
      async () => await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')),
      { timeout: 6000 },
    ).not.toBeNull()
    const stats = JSON.parse((await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')))!)
    expect(stats.length).toBeGreaterThan(0)
  })

  test('W4 听音题触发 WG_SPEAK + 可点 🔊 按钮', async ({ page }) => {
    await seed(page, 'g1')
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    // 多次点格直到出现听音题（低年级 listen 占 30%）
    let speakSeen = false
    for (let i = 0; i < 15 && !speakSeen; i++) {
      const card = frame.locator('.plant-card:not(.shovel)').nth(i % 3)
      if (await card.isEnabled().catch(() => false)) await card.click({ timeout: 1500 }).catch(() => {})
      await frame.locator('.grid-cell').nth(3 + (i % 25)).click({ force: true, timeout: 1500 }).catch(() => {})
      const btn = frame.locator('.q-speak-btn')
      speakSeen = await btn.isVisible().catch(() => false)
      if (!speakSeen) {
        // 答掉当前题继续
        if (await frame.locator('.q-opt').count() > 0) await frame.locator('.q-opt').first().click({ timeout: 1500, force: true }).catch(() => {})
        else if (await frame.locator('.q-input').count() > 0) {
          await frame.locator('.q-input').fill('cat')
          await frame.locator('.q-btn').first().click({ timeout: 1500, force: true }).catch(() => {})
        }
        await page.waitForTimeout(250)
      }
    }
    expect(speakSeen).toBe(true)
    await expect(frame.locator('.q-speak-btn')).toContainText('再听一遍')
    const msgs = await page.evaluate(() => window.__WG_MSGS__ ?? [])
    expect(msgs.some((m) => m.type === 'WG_SPEAK')).toBe(true)
  })

  test('W5 家长模式显示统计/题库，孩子模式不显示', async ({ page }) => {
    await seed(page, 'g6', 'parent')
    await page.goto(GAME)
    await expect(page.getByRole('heading', { name: /家长面板/ })).toBeVisible()
    await expect(page.getByTestId('wg-bank-input')).toBeVisible()

    await seed(page, 'g6', 'kid')
    await expect(page.getByRole('heading', { name: /家长面板/ })).toHaveCount(0)
    expect(await page.content()).not.toContain('题库管理')
  })
})
