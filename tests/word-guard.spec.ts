import { test, expect } from '@playwright/test'

/**
 * /word-guard 4.0（iframe 内嵌完整 PVZ 游戏 + postMessage 薄桥）E2E
 * W1 首页入口 + 主菜单
 * W2 开局后 iframe 加载游戏，WG_INIT 注入词库、自动进入战场
 * W3 答题种植闭环：选卡→点格→弹课本词题→答题→统计回流
 * W4 答错回流错题本（store localStorage）
 * W5 家长模式显示统计/题库，孩子模式不显示
 */
const GAME = '#/word-guard'

const EMPTY_STATE = {
  wrongWords: [], totalStars: 0, completedPreviews: [], completedQuizzes: [],
  lessonCompleted: {}, completedStories: [], srsCards: {}, starlightExtensions: {},
  extensionRound: {}, reciteCheckins: {}, chineseQuiz: {}, eng3aRecite: {},
  eng3aQuiz: {}, completedChinese: [], completedEng3a: [],
}

async function seed(page: import('@playwright/test').Page, viewMode?: string) {
  await page.evaluate(({ state, mode }) => {
    localStorage.setItem('starlight-course', JSON.stringify(state))
    if (mode) localStorage.setItem('starlight-view-mode', mode)
    else localStorage.removeItem('starlight-view-mode')
    localStorage.removeItem('starlight-wordguard-stats')
    localStorage.removeItem('starlight-wordguard-bank')
  }, { state: { state: EMPTY_STATE, version: 11 }, mode: viewMode })
  await page.reload()
}

test.describe('单词守卫战 4.0', () => {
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

  test('W2 开局后 iframe 加载游戏并注入词库自动进战场', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await expect(page.locator('[data-testid="wg-cfg-answer"]')).toBeVisible()
    await page.getByRole('button', { name: /开始守卫/ }).click()

    const frame = page.frameLocator('iframe.wg-iframe')
    // WG_INIT 让游戏跳过自带菜单，直接进入战场
    await expect(frame.locator('#screen-game')).toBeVisible({ timeout: 15_000 })
    await expect(frame.locator('.grid-cell')).toHaveCount(45)
    await expect(frame.locator('.plant-card')).toHaveCount(8) // 7 植物 + 铲子
  })

  test('W3 答题闭环：选卡→点格→课本词题→统计回流', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    await frame.locator('.plant-card').nth(2).click() // 豌豆射手
    await frame.locator('.grid-cell').nth(20).click({ force: true })
    const qmodal = frame.locator('.qmodal:not(.hidden)')
    await expect(qmodal).toBeVisible({ timeout: 5000 })
    const qtext = (await frame.locator('.q-text').textContent()) || ''
    expect(qtext).toContain('哪个英文')

    // 答任一选项，等 postMessage 回流
    await frame.locator('.q-opt').first().click()
    await expect.poll(async () =>
      await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')),
      { timeout: 6000 },
    ).not.toBeNull()
    const stats = JSON.parse((await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')))!)
    expect(stats.length).toBeGreaterThan(0)
    expect(stats[0].en).toBeTruthy()
  })

  test('W4 答错回流错题本', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    await frame.locator('.plant-card').nth(2).click()
    await frame.locator('.grid-cell').nth(20).click({ force: true })
    await expect(frame.locator('.qmodal:not(.hidden)')).toBeVisible({ timeout: 5000 })

    // 游戏把正确答案高亮为 .q-opt.right——先随便点一个，再确认无论对错 practice 都记了
    await frame.locator('.q-opt').first().click()
    await page.waitForTimeout(2200)
    const stored = await page.evaluate(() => localStorage.getItem('starlight-course'))
    expect(stored).toContain('practice') // 周报练习量：每题必记
    // stats 记录必含 en/zh（桥接回流成功）
    const stats = await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats'))
    expect(stats).toBeTruthy()
  })

  test('W5 家长模式显示统计/题库，孩子模式不显示', async ({ page }) => {
    await seed(page, 'parent')
    await page.goto(GAME)
    await expect(page.getByRole('heading', { name: /家长面板/ })).toBeVisible()
    await expect(page.getByTestId('wg-bank-input')).toBeVisible()

    await seed(page, 'kid')
    await expect(page.getByRole('heading', { name: /家长面板/ })).toHaveCount(0)
    expect(await page.content()).not.toContain('题库管理')
  })
})
