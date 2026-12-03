import { test, expect } from '@playwright/test'
import { collectLessonWords } from '../src/data/wordGuard'

/**
 * /word-guard 3.0（真实 PVZ 素材 + 完整功能）E2E
 * W1 首页入口 + 主菜单（单人/对战）
 * W2 配置 → 单人开局 → 7 植物卡 + 真实素材
 * W3 答题种植闭环：选卡 → 点格 → 答对种下
 * W4 答错显示正确答案 + 错词入错题本
 * W5 敌人持续推进（实时塔防）
 * W6 双人对战：同题竞速，先答对者召唤单位
 * W7 家长模式：学习统计 + 题库管理可见；孩子模式不可见
 */
const GAME = '#/word-guard'

const EMPTY_STATE = {
  wrongWords: [], totalStars: 0, completedPreviews: [], completedQuizzes: [],
  lessonCompleted: {}, completedStories: [], srsCards: {}, starlightExtensions: {},
  extensionRound: {}, reciteCheckins: {}, chineseQuiz: {}, eng3aRecite: {},
  eng3aQuiz: {}, completedChinese: [], completedEng3a: [],
}

async function seed(page: import('@playwright/test').Page, viewMode?: string) {
  // 直接写 localStorage + reload：hash 导航不会触发 addInitScript
  await page.evaluate(({ state, mode }) => {
    localStorage.setItem('starlight-course', JSON.stringify(state))
    if (mode) localStorage.setItem('starlight-view-mode', mode)
    else localStorage.removeItem('starlight-view-mode')
    localStorage.removeItem('starlight-wordguard-stats')
    localStorage.removeItem('starlight-wordguard-bank')
  }, { state: { state: EMPTY_STATE, version: 11 }, mode: viewMode })
  await page.reload()
}

function enOf(zh: string): string {
  const w = collectLessonWords({}).find((x) => x.zh === zh)
  if (!w) throw new Error(`词库里找不到 "${zh}"`)
  return w.en
}

/** 从主菜单进入单人配置页并开局 */
async function startSolo(page: import('@playwright/test').Page) {
  await page.locator('[data-testid="wg-mode-solo"]').click()
  await expect(page.locator('[data-testid="wg-cfg-answer"]')).toBeVisible()
  await page.getByRole('button', { name: /开始守卫/ }).click()
  await expect(page.locator('[data-testid="wg-field"]')).toBeVisible()
}

test.describe('单词守卫战 3.0', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
  })

  test('W1 首页入口 + 主菜单两个模式', async ({ page }) => {
    await page.goto('/')
    const entry = page.locator('a.wg-home-entry')
    await expect(entry).toContainText('单词守卫战')
    await entry.click()
    await expect(page).toHaveURL(/#\/word-guard$/)
    await expect(page.locator('[data-testid="wg-mode-solo"]')).toContainText('单人生存')
    await expect(page.locator('[data-testid="wg-mode-duel"]')).toContainText('双人对战')
  })

  test('W2 单人开局：7 植物卡 + 真实素材可见', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await startSolo(page)
    // 7 张植物卡都用真实 PNG
    await expect(page.locator('[data-testid^="wg-card-"]')).toHaveCount(7)
    const cardImg = page.locator('[data-testid="wg-card-peashooter"] img')
    await expect(cardImg).toHaveAttribute('src', /\/wg-assets\/cards\/Peashooter\.png/)
    // 草坪背景图为真实素材
    await expect(page.locator('.wg-bg')).toHaveAttribute('src', /\/wg-assets\/background1\.jpg/)
    // 5×9 = 45 格
    await expect(page.locator('[data-testid="wg-cell"]')).toHaveCount(45)
  })

  test('W3 选卡→点格→答对种下守卫', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await startSolo(page)
    await page.locator('[data-testid="wg-card-peashooter"]').click()
    // 点中间格，避开顶部 sticky header 与小推车
    await page.locator('[data-testid="wg-cell"]').nth(20).click()
    await expect(page.locator('[data-testid="wg-quiz"]')).toBeVisible()
    const zh = (await page.locator('.wg-quiz-prompt b').textContent())!.trim()
    const en = enOf(zh)
    await page.locator(`[data-testid="wg-choice"]:has-text("${en}")`).first().click()
    await expect(page.locator('[data-testid="wg-quiz"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="wg-plant"]')).toHaveCount(1)
    // 统计已记录
    const stats = await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats'))
    expect(stats).toContain(en)
  })

  test('W4 答错显示正确答案 + 错词入错题本', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await startSolo(page)
    await page.locator('[data-testid="wg-card-peashooter"]').click()
    await page.locator('[data-testid="wg-cell"]').nth(20).click()
    const zh = (await page.locator('.wg-quiz-prompt b').textContent())!.trim()
    const en = enOf(zh)
    await page.locator('[data-testid="wg-choice"]').filter({ hasNotText: en }).first().click()
    await expect(page.locator('[data-testid="wg-quiz-feedback"]')).toContainText(en)
    const stored = await page.evaluate(() => localStorage.getItem('starlight-course'))
    expect(stored).toContain('wordguard')
  })

  test('W5 敌人持续推进', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await startSolo(page)
    const enemy = page.locator('[data-testid="wg-enemy"]').first()
    await expect(enemy).toBeVisible({ timeout: 10_000 })
    const x1 = await enemy.evaluate((el) => (el as HTMLElement).style.left)
    await page.waitForTimeout(1000)
    const x2 = await enemy.evaluate((el) => (el as HTMLElement).style.left)
    expect(parseFloat(x2)).toBeLessThan(parseFloat(x1))
  })

  test('W6 双人对战：同题竞速', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-duel"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    await expect(page.locator('[data-testid="wg-duel"]')).toBeVisible()
    await expect(page.locator('[data-testid="wg-duel-question"]')).toBeVisible()
    await expect(page.locator('[data-testid="wg-duel-choice-plant"]')).toHaveCount(4)
    await expect(page.locator('[data-testid="wg-duel-choice-zombie"]')).toHaveCount(4)
    // 植物方答对 → 召唤单位、对方锁定
    const zh = (await page.locator('[data-testid="wg-duel-question"] b').textContent())!.trim()
    const en = enOf(zh)
    await page.locator(`[data-testid="wg-duel-choice-plant"]:has-text("${en}")`).first().click()
    // 先答对者召唤己方单位（真实素材图出现），且对方基地掉血
    await expect(page.locator('.wg-duel-unit').first()).toBeVisible({ timeout: 5000 })
    await expect(page.locator('[data-testid="wg-duel"] .is-zombie .wg-duel-hp')).toContainText('🖤')
  })

  test('W7 家长模式显示统计/题库，孩子模式不显示', async ({ page }) => {
    await seed(page, 'parent')
    await page.goto(GAME)
    await expect(page.getByRole('heading', { name: /家长面板/ })).toBeVisible()
    await expect(page.getByTestId('wg-bank-input')).toBeVisible()

    await seed(page, 'kid')
    await expect(page.getByRole('heading', { name: /家长面板/ })).toHaveCount(0)
    expect(await page.content()).not.toContain('题库管理')
  })
})
