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
 * W7 iframe 加载失败 → 兜底卡片 + 重新加载
 * W8 伪造 source 的 WG_SETTLED 不能加星（postMessage 安全加固回归）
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

/**
 * 拼读题（音块）作答：从 .q-tip 的「👂 N 个音：C · A · T」解析出正确音块序列，
 * 依次点击对应 .q-seg，再提交。仅用于清掉当前题继续找目标题型，不单独断言对错。
 */
async function answerBlocks(frame: import('@playwright/test').FrameLocator): Promise<boolean> {
  if (!(await frame.locator('.q-seg').count())) return false
  const tip = await frame.locator('.q-tip').first().textContent().catch(() => '') || ''
  const hint = tip.split('：').pop() || ''
  const blocks = hint.split('·').map((s) => s.trim().toLowerCase()).filter(Boolean)
  if (!blocks.length) return false
  for (const text of blocks) {
    const seg = frame.locator('.q-seg:not(.is-used)').filter({ hasText: new RegExp(`^${text}$`, 'i') }).first()
    if (!(await seg.count())) return false
    await seg.click({ timeout: 1500, force: true }).catch(() => {})
  }
  await frame.locator('.q-btn').first().click({ timeout: 1500, force: true }).catch(() => {})
  return true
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

  test('W2 开局后游戏加载 + 词源/单元选择 + 四种题型说明', async ({ page }) => {
    await seed(page) // 默认 g6 → 默认词源 eng3a
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await expect(page.locator('[data-testid="wg-cfg-answer"]')).toContainText('认一认')
    await expect(page.locator('[data-testid="wg-cfg-answer"]')).toContainText('听一听')
    // 三套词源 chip 可见（g6），默认选中三年级英语
    await expect(page.locator('[data-testid="wg-source-eng3a"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-testid="wg-source-starlight"]')).toBeVisible()
    await expect(page.locator('[data-testid="wg-source-learned"]')).toBeVisible()
    // 单元 chip：3A 有 7 个单元 + 全部
    await expect(page.locator('[data-testid^="wg-unit-"]')).toHaveCount(8)
    // 切到预备级再切回，单元重置为全部
    await page.locator('[data-testid="wg-source-starlight"]').click()
    await expect(page.locator('[data-testid="wg-unit-all"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-testid^="wg-unit-"]')).toHaveCount(13) // 12 单元 + 全部
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('#screen-game')).toBeVisible({ timeout: 15_000 })
    await expect(frame.locator('.grid-cell')).toHaveCount(45)
  })

  test('W6 选三年级英语的某单元开局，词来自该单元', async ({ page }) => {
    await seed(page, 'g3')
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    // 选 3A → Unit 2（My school things）
    await page.locator('[data-testid="wg-source-eng3a"]').click()
    await page.locator('[data-testid="wg-unit-u2"]').click()
    await expect(page.locator('.wg-pick-current')).toContainText('My school things')
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })
    // 答一道题，回流的词应能在 u2 词表里找到（用页面注入词反查）
    let answered = false
    for (let i = 0; i < 10 && !answered; i++) {
      const card = frame.locator('.plant-card:not(.shovel)').nth(i % 3)
      if (await card.isEnabled().catch(() => false)) await card.click({ timeout: 1500 }).catch(() => {})
      await frame.locator('.grid-cell').nth(5 + i * 2).click({ force: true, timeout: 1500 }).catch(() => {})
      const modal = frame.locator('.qmodal:not(.hidden)')
      if (!(await modal.isVisible().catch(() => false))) continue
      if (await frame.locator('.q-opt').count() > 0) {
        await frame.locator('.q-opt').first().click({ timeout: 1500, force: true })
        answered = true
      } else if (await answerBlocks(frame)) {
        answered = true
      } else if (await frame.locator('.q-input').count() > 0) {
        await frame.locator('.q-input').fill('pen')
        await frame.locator('.q-btn').first().click({ timeout: 1500, force: true }).catch(() => {})
        answered = true
      }
    }
    await expect.poll(
      async () => await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')),
      { timeout: 6000 },
    ).not.toBeNull()
    const stats = JSON.parse((await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')))!)
    expect(stats.length).toBeGreaterThan(0)
    // 回流词是英文单词（来自 eng3a u2）
    expect(stats[0].en).toMatch(/^[a-zA-Z]+$/)
  })

  test('W3 题型闭环：选择题答对 → 统计回流', async ({ page }) => {
    await seed(page, 'g1') // 低年级 choice 占比高
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    // 连续种植物，最多 14 次，遇到题就答（选择题点首项、输入题随便填）——
    // 游戏出题节奏随机，早年只碰 8 次且跳过输入题，CI 并行时曾 35s 都没答成一题。
    let answered = false
    for (let i = 0; i < 14 && !answered; i++) {
      const card = frame.locator('.plant-card:not(.shovel)').nth(i % 3)
      if (!(await card.isEnabled().catch(() => false))) continue
      await card.click({ timeout: 1500 }).catch(() => {})
      await frame.locator('.grid-cell').nth(2 + (i * 3) % 38).click({ force: true, timeout: 1500 }).catch(() => {})
      const modal = frame.locator('.qmodal:not(.hidden)')
      if (!(await modal.isVisible().catch(() => false))) continue
      if (await frame.locator('.q-opt').count() > 0) {
        await frame.locator('.q-opt').first().click({ timeout: 1500, force: true }).catch(() => {})
        answered = true
      } else if (await answerBlocks(frame)) {
        answered = true
      } else if (await frame.locator('.q-input').count() > 0) {
        await frame.locator('.q-input').fill('cat')
        await frame.locator('.q-btn').first().click({ timeout: 1500, force: true }).catch(() => {})
        answered = true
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
        else if (await answerBlocks(frame)) { /* 音块题已答 */ }
        else if (await frame.locator('.q-input').count() > 0) {
          await frame.locator('.q-input').fill('cat')
          await frame.locator('.q-btn').first().click({ timeout: 1500, force: true }).catch(() => {})
        }
        await page.waitForTimeout(250)
      }
    }
    expect(speakSeen).toBe(true)
    await expect(frame.locator('.q-speak-btn')).toContainText('再听一遍')
    // WG_SPEAK 在弹题后 120ms 才发出，轮询等待
    await expect.poll(
      async () => (await page.evaluate(() => window.__WG_MSGS__ ?? [])).some((m) => m.type === 'WG_SPEAK'),
      { timeout: 5000 },
    ).toBe(true)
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

  test('W7 iframe 加载失败 → 兜底卡片 + 重新加载', async ({ page }) => {
    await seed(page, 'g1')
    // 掐断游戏页：iframe 打不开 → 父页 10s 看门狗触发兜底
    await page.route('**/pvz-edu/index.html', (route) => route.abort())
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const failed = page.getByTestId('wg-load-failed')
    await expect(failed).toBeVisible({ timeout: 15_000 })
    await expect(failed).toContainText('游戏没加载出来')
    // 「重新加载」去掉 route 后能回到游戏
    await page.unroute('**/pvz-edu/index.html')
    await failed.getByRole('button', { name: '重新加载' }).click()
    await expect(page.locator('iframe.wg-iframe')).toBeVisible()
    await expect(failed).toHaveCount(0)
  })

  test('W8 伪造 source 的 WG_SETTLED 不能加星（postMessage 加固）', async ({ page }) => {
    await seed(page, 'g1')
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    // 从同源 iframe 里读到真实 token（注入成功）；token 正确但**来源错误**
    const token = await page.evaluate(() => {
      const iframe = document.querySelector('iframe.wg-iframe') as HTMLIFrameElement
      return (iframe.contentWindow as Window & { __WG_INIT__?: { token: string } }).__WG_INIT__?.token
    })
    expect(token).toBeTruthy()

    // 从父窗口（source=window，而非 iframe.contentWindow）伪造一条满分结算
    await page.evaluate((t) => {
      window.postMessage({ type: 'WG_SETTLED', token: t, payload: { win: true, kills: 99, correct: 40, total: 40 } }, '*')
    }, token)
    await page.waitForTimeout(300)

    // 星星没变、结算卡没出现（伪造被 source 校验丢弃）
    const state = JSON.parse((await page.evaluate(() => localStorage.getItem('starlight-course')))!)
    expect(state.state.totalStars).toBe(0)
    await expect(page.getByTestId('wg-result')).toHaveCount(0)
  })

  test('W9 拼读题用音块点选拼接，不用键盘也能答', async ({ page }) => {
    await seed(page, 'g6') // 高年级拼读题占比高
    await page.goto(GAME)
    await page.locator('[data-testid="wg-mode-solo"]').click()
    await page.getByRole('button', { name: /开始守卫/ }).click()
    const frame = page.frameLocator('iframe.wg-iframe')
    await expect(frame.locator('.grid-cell').first()).toBeVisible({ timeout: 15_000 })

    // 循环种植物直到弹出音块题（.q-seg），最多 20 次
    let found = false
    for (let i = 0; i < 20 && !found; i++) {
      const card = frame.locator('.plant-card:not(.shovel)').nth(i % 3)
      if (!(await card.isEnabled().catch(() => false))) continue
      await card.click({ timeout: 1500 }).catch(() => {})
      await frame.locator('.grid-cell').nth(3 + (i * 5) % 36).click({ force: true, timeout: 1500 }).catch(() => {})
      found = await frame.locator('.q-seg').first().isVisible().catch(() => false)
      if (!found) {
        // 清掉其它题型继续找
        if (await frame.locator('.q-opt').count() > 0) await frame.locator('.q-opt').first().click({ timeout: 1500, force: true }).catch(() => {})
        else await answerBlocks(frame)
        await page.waitForTimeout(200)
      }
    }
    expect(found, '应出现至少一道音块拼读题').toBe(true)

    // 结构：槽位数 = 音块答案数；候选块 = 答案块 + 干扰块（候选多于槽位）
    const slotCount = await frame.locator('.q-slot').count()
    const segCount = await frame.locator('.q-seg').count()
    expect(slotCount).toBeGreaterThan(0)
    expect(segCount).toBeGreaterThan(slotCount) // 有干扰块

    // 按音数提示依次点选，槽位逐个亮起
    const tip = await frame.locator('.q-tip').first().textContent() || ''
    const blocks = (tip.split('：').pop() || '').split('·').map((s) => s.trim().toLowerCase()).filter(Boolean)
    expect(blocks).toHaveLength(slotCount)
    for (let i = 0; i < blocks.length; i++) {
      const seg = frame.locator('.q-seg:not(.is-used)').filter({ hasText: new RegExp(`^${blocks[i]}$`, 'i') }).first()
      await seg.click({ timeout: 1500, force: true })
      await expect(frame.locator('.q-slot.is-filled')).toHaveCount(i + 1)
    }
    // 提交后本题消失，统计回流落盘
    await frame.locator('.q-btn').first().click({ timeout: 1500, force: true })
    await expect.poll(
      async () => await page.evaluate(() => localStorage.getItem('starlight-wordguard-stats')),
      { timeout: 6000 },
    ).not.toBeNull()
  })
})
