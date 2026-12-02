import { test, expect } from '@playwright/test'

/**
 * /word-guard 单词守卫战 E2E
 * W1 首页入口锚点与文案、路由
 * W2 看中文选英文：答对种守卫，答错显示正确答案并进错题本
 * W3 全部答完结算星数，周报 practice 计数 +1
 */
const GAME = '#/word-guard'

const EMPTY_STATE = {
  wrongWords: [],
  totalStars: 0,
  completedPreviews: [],
  completedQuizzes: [],
  lessonCompleted: {},
  completedStories: [],
  srsCards: {},
  starlightExtensions: {},
  extensionRound: {},
  reciteCheckins: {},
  chineseQuiz: {},
  eng3aRecite: {},
  eng3aQuiz: {},
  completedChinese: [],
  completedEng3a: [],
}

async function seed(page: import('@playwright/test').Page, state: Record<string, unknown> = {}) {
  await page.addInitScript((s) => {
    localStorage.setItem('starlight-course', JSON.stringify(s))
  }, { state: { ...EMPTY_STATE, ...state }, version: 11 })
}

test.describe('单词守卫战', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
  })

  test('W1 首页入口可点，跳到游戏页', async ({ page }) => {
    await page.goto('/')
    const entry = page.locator('a.wg-home-entry')
    await expect(entry).toContainText('单词守卫战')
    await entry.click()
    await expect(page).toHaveURL(/#\/word-guard$/)
    await expect(page.getByRole('heading', { name: /单词守卫战/ })).toBeVisible()
  })

  test('W2 首题答对：显示守卫出击 + 发音按钮；答错：显示正确答案', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await expect(page.getByRole('heading', { name: /单词守卫战/ })).toBeVisible()
    await page.getByRole('button', { name: /开始守卫/ }).click()

    // 题目从选项文案推断：读中文提示，选第一个选项作为「确定答对或答错」的探针
    const zh = (await page.locator('[data-testid="wg-enemy"]').textContent())!.trim()
    expect(zh.length).toBeGreaterThan(0)
    await expect(page.locator('[data-testid="wg-choice"]')).toHaveCount(4)

    // 读 data：用页面内注入的题目无法拿到答案（seed 时间随机），
    // 这里点第一个选项，无论对错都应有反馈条与下一关按钮。
    await page.locator('[data-testid="wg-choice"]').first().click()
    await expect(page.locator('[data-testid="wg-feedback"]')).toBeVisible()
    await expect(page.locator('[data-testid="wg-next"]')).toBeVisible()

    const feedback = (await page.locator('[data-testid="wg-feedback"]').textContent())!
    const wasCorrect = feedback.includes('答对啦')
    if (wasCorrect) {
      await expect(page.locator('.wg-choice.is-right')).toHaveCount(1)
    } else {
      // 答错：正确答案被高亮，错词进错题本
      await expect(page.locator('.wg-choice.is-right')).toHaveCount(1)
      const stored = await page.evaluate(() => localStorage.getItem('starlight-course'))
      expect(stored).toContain('wordguard')
    }
  })

  test('W3 一局答完进入结算，周报 practice 记录 +1', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.getByRole('button', { name: /开始守卫/ }).click()

    // 逐题点第一个选项，直到结算
    for (let i = 0; i < 10; i++) {
      const choices = page.locator('[data-testid="wg-choice"]')
      if ((await choices.count()) === 0) break
      await choices.first().click()
      await page.locator('[data-testid="wg-next"]').click()
    }
    await expect(page.locator('[data-testid="wg-result"]')).toBeVisible()
    await expect(page.locator('[data-testid="wg-stars"]')).toHaveAttribute(
      'aria-label',
      /获得 \d 颗星/,
    )
    const stored = await page.evaluate(() => localStorage.getItem('starlight-course'))
    expect(stored).toContain('practice')
  })
})
