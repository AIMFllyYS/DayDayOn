import { expect, it, vi } from 'vitest'
import { DEFAULT_PALETTE } from '@/features/checkin/share/poster/palette'
import { landscape, themes, type Theme } from './scenery'

it('每个主题绘制完成后都释放天空裁切区域，不裁掉后续原卡', () => {
  let level = 0
  const ctx = new Proxy(
    {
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
        return Reflect.get(target, key) ?? (() => ({ addColorStop: () => undefined }))
      },
    },
  )
  vi.stubGlobal('Path2D', class {})
  try {
    for (const theme of Object.keys(themes) as Theme[]) {
      landscape(ctx as unknown as CanvasRenderingContext2D, theme, DEFAULT_PALETTE)
      expect(level, theme).toBe(0)
    }
  } finally {
    vi.unstubAllGlobals()
  }
})
