import { test, expect } from '@playwright/test'
import { collectLessonWords } from '../src/data/wordGuard'

/**
 * /word-guard 单词守卫战（真·实时塔防）E2E
 * W1 首页入口锚点与文案、路由
 * W2 种植闭环：选卡 → 点格 → 答题 → 答对种下守卫、阳光扣除
 * W3 答错：显示正确答案 + 错词进错题本
 * W4 winTest 模式：等待延迟结算，显示星数
 */
const GAME = '#/word-guard'

const EMPTY_STATE = {
  wrongWords: [], totalStars: 0, completedPreviews: [], completedQuizzes: [],
  lessonCompleted: {}, completedStories: [], srsCards: {}, starlightExtensions: {},
  extensionRound: {}, reciteCheckins: {}, chineseQuiz: {}, eng3aRecite: {},
  eng3aQuiz: {}, completedChinese: [], completedEng3a: [],
}

async function seed(page: import('@playwright/test').Page) {
  await page.addInitScript((s) => {
    localStorage.setItem('starlight-course', JSON.stringify(s))
  }, { state: EMPTY_STATE, version: 11 })
}

/** 从词库反查：题目中文 → 正确英文（seed 随机也无妨，映射唯一） */
function enOf(zh: string): string {
  const w = collectLessonWords({}).find((x) => x.zh === zh)
  if (!w) throw new Error(`词库里找不到 "${zh}"`)
  return w.en
}

test.describe('单词守卫战 · 塔防', () => {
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

  test('W2 选卡→点格→答对→种下守卫，阳光扣除', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.getByRole('button', { name: /开始守卫/ }).click()
    await expect(page.locator('[data-testid="wg-field"]')).toBeVisible()
    await expect(page.locator('[data-testid="wg-card-pea"]')).toBeVisible()

    const sunBefore = Number((await page.locator('.wg-sun').textContent())!.trim())
    await page.locator('[data-testid="wg-card-pea"]').click()
    await expect(page.locator('[data-testid="wg-card-pea"]')).toHaveAttribute('aria-pressed', 'true')

    // 点第一行第一格 → 弹题并暂停
    await page.getByRole('button', { name: '第 1 行第 1 格' }).click()
    await expect(page.locator('[data-testid="wg-quiz"]')).toBeVisible()
    const zh = (await page.locator('.wg-quiz-prompt b').textContent())!.trim()
    const en = enOf(zh)
    await page.locator(`[data-testid="wg-choice"]:has-text("${en}")`).first().click()

    // 答对：弹窗消失，植物出现在场上，阳光扣除 50
    await expect(page.locator('[data-testid="wg-quiz"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="wg-plant"]')).toHaveCount(1)
    const sunAfter = Number((await page.locator('.wg-sun').textContent())!.trim())
    expect(sunAfter).toBe(sunBefore - 50)
  })

  test('W3 答错：显示正确答案，错词进错题本', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.getByRole('button', { name: /开始守卫/ }).click()
    await page.locator('[data-testid="wg-card-pea"]').click()
    await page.getByRole('button', { name: '第 1 行第 1 格' }).click()
    await expect(page.locator('[data-testid="wg-quiz"]')).toBeVisible()

    const zh = (await page.locator('.wg-quiz-prompt b').textContent())!.trim()
    const en = enOf(zh)
    // 故意点一个错误选项
    const wrong = page.locator('[data-testid="wg-choice"]').filter({ hasNotText: en }).first()
    await wrong.click()
    await expect(page.locator('[data-testid="wg-quiz-feedback"]')).toContainText(en)
    await expect(page.getByRole('button', { name: '再试一次' })).toBeVisible()

    const stored = await page.evaluate(() => localStorage.getItem('starlight-course'))
    expect(stored).toContain('wordguard')
  })

  test('W5 敌人持续推进，这是实时塔防而非答题器', async ({ page }) => {
    await seed(page)
    await page.goto(GAME)
    await page.getByRole('button', { name: /开始守卫/ }).click()
    await expect(page.locator('[data-testid="wg-field"]')).toBeVisible()

    // 等第一只敌人出生（spawn at 2s），连续采样它的 left 百分比
    const enemy = page.locator('[data-testid="wg-enemy"]').first()
    await expect(enemy).toBeVisible({ timeout: 10_000 })
    const x1 = await enemy.evaluate((el) => (el as HTMLElement).style.left)
    await page.waitForTimeout(1000)
    const x2 = await enemy.evaluate((el) => (el as HTMLElement).style.left)
    // 敌人向左推进：left 百分比下降
    expect(parseFloat(x2)).toBeLessThan(parseFloat(x1))
  })

  test('W4 结算：winTest 模式等待延迟后显示星数', async ({ page }) => {
    await seed(page)
    await page.goto(`${GAME}?wgtest=win`)
    await page.getByRole('button', { name: /开始守卫/ }).click()
    await expect(page.locator('[data-testid="wg-field"]')).toBeVisible()
    // winTest 5 秒延迟后无敌人 → 胜利结算
    await expect(page.locator('[data-testid="wg-result"]')).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('[data-testid="wg-stars"]')).toHaveAttribute(
      'aria-label', /获得 \d 颗星/,
    )
  })
})
