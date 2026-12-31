import { expect, it } from 'vitest'
import { mapLayout, course, at } from './layout'
import type { Stop } from './pages'

it('各站点避开标题、页脚和同列地标，航线按原顺序经过每一站', () => {
  const stop: Stop = {
    kind: 'island',
    module: 'study',
    state: '达成',
    time: '',
    title: '阅读',
    detail: '',
    value: '',
    caption: '旁注',
  }
  for (let n = 1; n <= 7; n++) {
    const volume = { stops: Array.from({ length: n }, () => stop), offset: 9 }
    for (const orientation of ['landscape', 'portrait'] as const) {
      const map = mapLayout(volume, orientation, 'islands')
      const curves = course(map)
      expect(map.w / map.h).toBe(map.wide ? 16 / 9 : 9 / 16)
      expect(curves.length).toBe(n + 1)
      map.anchors.forEach(({ x, y, scale, number }, i) => {
        expect(at(curves[i]!, 1)).toEqual({ x, y })
        expect(at(curves[i + 1]!, 0)).toEqual({ x, y })
        expect(number).toBe(10 + i)
        expect(x - 174 * scale).toBeGreaterThan(35)
        expect(x + 174 * scale).toBeLessThan(map.w - 35)
        expect(y - 184 * scale).toBeGreaterThan(map.wide ? 189 : 305)
        expect(y + 184 * scale).toBeLessThan(map.wide ? 894 : 1659)
        if (i >= 2) {
          const prev = map.anchors[i - 2]!
          const space = map.wide ? x - prev.x : y - prev.y
          expect(space).toBeGreaterThan((scale + prev.scale) * 184)
        }
      })
    }
  }
})
