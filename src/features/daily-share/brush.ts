import { alpha, getFontStacks, readPaletteFromDom } from '@/features/checkin/share/poster/palette'
import { drawSparkle, truncateText } from '@/features/checkin/share/poster/draw'
import type { Theme } from './scenery'
import type { MapLayout } from './layout'
import type { PosterPalette } from '@/features/checkin/share/poster/types'

type Paint = string | CanvasGradient
export type Brush = ReturnType<typeof brush>

// 调色板均为十六进制 sRGB。保留可继续混合的六位色值，避免 WebView 在
// CanvasGradient.addColorStop 中解析相对色、嵌套 color-mix 时抛出 SyntaxError。
function rgb(color: string) {
  const hex = color.slice(1)
  const n = Number.parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}

function hex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

export function mix(a: string, b: string, percent: number) {
  const t = Math.max(0, Math.min(1, percent / 100))
  if (b === 'transparent') return alpha(a.length === 4 ? hex(...rgb(a)) : a, t)
  const [r, g, blue] = rgb(a)
  const [r2, g2, blue2] = rgb(b)
  return hex(r * t + r2 * (1 - t), g * t + g2 * (1 - t), blue * t + blue2 * (1 - t))
}

export function brush(
  ctx: CanvasRenderingContext2D,
  layout: MapLayout,
  theme: Theme,
  p: PosterPalette = readPaletteFromDom(),
  logo: HTMLImageElement | null = null,
) {
  const t = p.tones
  const [sky, glow, land] = (
    {
      night: [t.study.ink, t.sleep.base, t.sleep.ink],
      dawn: [t.custom.ink, t.diet.base, t.primary.ink],
      meadow: [t.study.ink, t.exercise.base, t.success.ink],
      island: [t.study.ink, t.study.base, t.exercise.ink],
      bloom: [t.custom.ink, t.custom.base, t.sleep.ink],
      snow: [t.study.ink, t.sleep.soft, t.sleep.ink],
    } as const
  )[theme]
  const light = p.surface,
    gold = p.tones.diet.base,
    ivory = p.tones.diet.soft
  const [red, green, blue] = rgb(mix(land, sky, 45))
  // 在 sRGB 中叠乘主题深色，保持六种风景下的白字对比度。
  const deep = hex(red * 0.24, green * 0.29, blue * 0.41)
  const fonts = getFontStacks()
  function line(d: string, stroke: Paint, width = 1) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke(new Path2D(d))
  }
  function path(d: string, fill: Paint, stroke?: Paint, width = 1) {
    const shape = new Path2D(d)
    ctx.fillStyle = fill
    ctx.fill(shape)
    if (stroke) {
      ctx.lineWidth = width
      ctx.strokeStyle = stroke
      ctx.stroke(shape)
    }
  }
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: Paint,
    stroke?: Paint,
    width = 1,
  ) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    if (stroke) {
      ctx.lineWidth = width
      ctx.strokeStyle = stroke
      ctx.stroke()
    }
  }
  function fill(x: number, y: number, w: number, h: number, paint: Paint) {
    ctx.fillStyle = paint
    ctx.fillRect(x, y, w, h)
  }
  function gradient(x: number, y: number, ex: number, ey: number, ...colors: string[]) {
    const g = ctx.createLinearGradient(x, y, ex, ey)
    colors.forEach((x, i) => g.addColorStop(i / (colors.length - 1), x))
    return g
  }
  function fade(x: number, y: number, w: number, h: number, color: string, opacity: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    ctx.globalAlpha *= opacity
    const g = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.5, mix(color, 'transparent', 62))
    g.addColorStop(1, mix(color, 'transparent', 0))
    fill(-1, -1, 2, 2, g)
    ctx.restore()
  }
  function star(x: number, y: number, r: number, color = ivory) {
    drawSparkle(ctx, x, y, r, color)
  }
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    paint: Paint,
    max: number,
    align: CanvasTextAlign = 'center',
    weight = 700,
    display = false,
    fit = false,
  ) {
    ctx.font = weight + ' ' + size + 'px ' + (display ? fonts.display : fonts.sans)
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = paint
    ctx.fillText(fit ? str : truncateText(ctx, str, max), x, y, max)
  }
  function place(x: number, y: number, s: number, draw: () => void, angle = 0) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.rotate(angle)
    draw()
    ctx.restore()
  }
  return {
    ...layout,
    logo,
    ctx,
    theme,
    p,
    light,
    ivory,
    deep,
    land,
    sky,
    glow,
    gold,
    fonts,
    place,
    oval,
    path,
    line,
    text,
    fill,
    star,
    fade,
    gradient,
  }
}
