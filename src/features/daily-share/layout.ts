import type { PosterOrientation } from '@/components/ui/report-share-sheet'
import type { Volume, Style } from './pages'

export type Point = { x: number; y: number }
export type Anchor = Point & { scale: number; number: number }
export type MapLayout = ReturnType<typeof mapLayout>

export function mapLayout(page: Volume, orientation: PosterOrientation, style: Style) {
  const wide = orientation === 'landscape'
  const w = wide ? 1920 : 1080,
    h = wide ? 1080 : 1920
  const n = page.stops.length
  // 可用区域固定在标题与页脚之间。给每个节点保留完整的图文高度，
  // 同列节点之间留出呼吸空间，不让最后一张卡的旁注进入页脚。
  const rowStep =
    n <= 1 ? 0 : n === 2 ? 548 : n === 3 ? 360 : n === 4 ? 272 : n === 5 ? 216 : 916 / (n - 1)
  const anchors = page.stops.map((stop, i): Anchor => {
    const t = n < 2 ? 0.5 : i / (n - 1)
    const side = i % 2 ? 1 : -1
    const indent = n < 3 ? 455 : n < 5 ? 310 : 235
    const framed = style === 'gallery' && stop.kind === 'island' && stop.card
    const maxHeight = framed ? 420 : 368
    const height = wide
      ? n === 1
        ? 592
        : n === 2
          ? 495
          : n <= 4
            ? 400
            : 354
      : n === 1
        ? 838
        : n === 2
          ? 490
          : Math.min(458, rowStep * 2 - 32)
    const scale = height / maxHeight
    const x = wide ? indent + t * (w - 2 * indent) : n === 1 ? 540 : 540 + side * 235
    const y = wide
      ? 535 + (n === 1 ? 0 : side * (n === 2 ? 66 : n < 5 ? 116 : 142))
      : 980 + rowStep * (i - (n - 1) / 2)
    return { x, y, scale, number: page.offset + i + 1 }
  })
  return { w, h, wide, anchors }
}

export type Curve = { a: Point; b: Point; c: Point; d: Point }

export function course({ anchors, w, h, wide }: MapLayout): Curve[] {
  if (!anchors.length) return []
  const to = anchors.at(-1)!
  const finalHigh = to.y <= 535
  const points: Point[] = [
    wide ? { x: 124, y: 712 } : { x: 737, y: 402 },
    ...anchors,
    wide ? { x: w - 149, y: finalHigh ? 718 : 338 } : { x: to.x > 540 ? 308 : 772, y: h - 363 },
  ]
  return points.slice(1).map((d, i) => {
    const a = points[i]!
    const dx = d.x - a.x,
      dy = d.y - a.y
    if (i === 0 || i === anchors.length) {
      const x = i === 0 ? 54 : w - 54
      return wide
        ? { a, b: { x, y: a.y }, c: { x, y: d.y }, d }
        : {
            a,
            b: { x: a.x + dx * 0.38, y: i === 0 ? a.y - 52 : a.y + 16 },
            c: { x: d.x - dx * 0.4, y: i === 0 ? a.y - 48 : d.y + 44 },
            d,
          }
    }
    // 侧向切入岛屿，缆绳在相邻地标的空隙中转弯。
    const b = wide
      ? { x: a.x + dx * (dy > 0 ? 0.82 : 0.35), y: a.y - 36 }
      : { x: a.x + dx * 0.79, y: a.y - 14 }
    const c = wide
      ? { x: d.x - dx * (dy > 0 ? 0.35 : 0.82), y: d.y - 36 }
      : { x: d.x - dx * 0.79, y: d.y + 14 }
    return { a, b, c, d }
  })
}

export function at({ a, b, c, d }: Curve, t: number) {
  const u = 1 - t
  function axis(k: 'x' | 'y') {
    return u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]
  }
  return { x: axis('x'), y: axis('y') }
}
