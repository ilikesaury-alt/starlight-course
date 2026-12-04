// @vitest-environment node
// PACE 交互契约（docs/interaction-language.md）的样式层守卫。
// 把「全局 reduced-motion 兜底」「令牌取值」「关键词焦点环」钉死，
// 防止将来改样式时把可访问性/动效契约改没了却无人察觉。
// 复用 src/components/btnClassGuard.test.ts 的思路：直接编译 SCSS 再断言产物。

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as sass from 'sass'

const ROOT = process.cwd()
const compile = () => sass.compile(join(ROOT, 'src/index.scss'), {
  style: 'expanded',
  silenceDeprecations: ['legacy-js-api', 'import'],
}).css

describe('PACE 交互契约 · 样式守卫', () => {
  it('全局 reduced-motion 兜底存在，并清零 delay（fill-mode:both 不藏内容）', () => {
    const css = compile()
    expect(css).toContain('prefers-reduced-motion: reduce')
    // 全局兜底的特征：animation-delay / transition-delay 都归零
    expect(css).toMatch(/animation-delay:\s*0s\s*!important/)
    expect(css).toMatch(/transition-delay:\s*0s\s*!important/)
    expect(css).toMatch(/animation-iteration-count:\s*1\s*!important/)
  })

  it('交互令牌取值与契约一致（moment-once = 600ms）', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/_tokens.scss'), 'utf8')
    expect(tokens).toMatch(/\$moment-once:\s*600ms/)
    expect(tokens).toMatch(/\$tap-min:\s*44px/)
    expect(tokens).toMatch(/\$focus-ring:\s*2px/)
  })

  it('关键焦点样式存在（flip 卡 / 配对项 / 昵称输入框 / 数学输入框）', () => {
    const css = compile()
    // 这些元素原本 outline:none 无替代，现在必须有 :focus-visible 焦点环
    expect(css).toMatch(/\.en3-flip-card:focus-visible/)
    expect(css).toMatch(/\.en3-match-item:focus-visible/)
    expect(css).toMatch(/\.pc-input:focus-visible/)
    expect(css).toMatch(/\.mp-input:focus-visible/)
  })

  it('小尺寸 speak-btn 的 44px 命中区兜底已进入产物', () => {
    const css = compile()
    expect(css).toMatch(/\.en3-match-speak \.speak-btn::after/)
    expect(css).toMatch(/width:\s*var\(--tap-min, 44px\)/)
  })
})
