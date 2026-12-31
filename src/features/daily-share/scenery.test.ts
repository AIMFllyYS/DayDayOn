import { expect, it, vi } from 'vitest'
import { DEFAULT_PALETTE } from '@/features/checkin/share/poster/palette'
import { mix } from './brush'
import { landscape, themes, type Theme } from './scenery'

it('混色支持嵌套，透明渐变保留 RGB 和指定的不透明度', () => {
  const mid = mix('#000', '#fff', 50)
  expect(mid).toBe('#808080')
  expect(mix(mid, '#000000', 25)).toBe('#202020')
  expect(mix(mid, 'transparent', 62)).toBe('rgba(128, 128, 128, 0.62)')
  expect(mix('#fff', 'transparent', 0)).toBe('rgba(255, 255, 255, 0)')
})

it('六种缩略图在不支持相对色的 WebView 也能画完且释放裁切区域', () => {
  let level = 0
  const colors = new Set<string>()
  const gradient = {
    addColorStop(_offset: number, color: string) {
      if (/rgb\(from|color-mix\(/i.test(color)) throw new DOMException(color, 'SyntaxError')
      colors.add(color)
    },
  }
  const ctx = new Proxy(
    {
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      save() {
        level++
      },
      restore() {
        level--
        expect(level).toBeGreaterThanOrEqual(0)
      },
    },
    {
      get(target, key) {
        return Reflect.get(target, key) ?? (() => undefined)
      },
    },
  )
  vi.stubGlobal('Path2D', class {})
  try {
    for (const theme of Object.keys(themes) as Theme[]) {
      landscape(ctx as unknown as CanvasRenderingContext2D, theme, DEFAULT_PALETTE)
      expect(level, theme).toBe(0)
      expect(colors.size).toBeGreaterThan(3)
      colors.clear()
    }
  } finally {
    vi.unstubAllGlobals()
  }
})
