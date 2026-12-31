import { paintReport } from '@/features/checkin/share/report-poster'
import { type Brush, mix } from './brush'
import { at, course, type Anchor } from './layout'
import { trim } from './frame'
import { island } from './islands'
import type { Stop, Style, Volume } from './pages'

type Landing = Extract<Stop, { kind: 'island' }>

function marker(b: Brush, final: boolean) {
  const { deep, ivory, gold, star, path, oval, place, ctx, line, gradient, fade } = b
  fade(0, 0, 108, 108, gold, 0.55)
  const metal = gradient(0, -58, 0, 71, gold, ivory, gold, b.p.tones.warning.base, ivory)
  oval(0, 0, 48, 48, deep, metal, 4)
  oval(0, 0, 40, 40, 'transparent', gold, 1.6)
  if (!final) {
    path('M-25 -10L31 -24L9 24L-2 1Z', metal)
    path('M-1 1L31 -24L-11 7L-9 19Z', ivory)
    star(-23, 14, 7)
    return
  }
  for (const d of [-1, 1]) {
    ctx.save()
    ctx.scale(d, 1)
    line('M0 57Q70 47 59 -26', gold, 2.4)
    for (let j = 0; j < 7; j++) {
      place(
        0,
        0,
        1,
        () => {
          path('M57 0Q43 -13 49 -24Q60 -8 57 0M58 0Q60 -19 76 -21Q69 -4 58 0', metal)
        },
        j * 0.213 - 0.29,
      )
    }
    ctx.restore()
  }
  path('M0 -33L10 -11L34 -9L16 8L20 31L0 19L-20 31L-16 8L-34 -9L-10 -11Z', metal)
  path('M0 -33V0L-34 -9L-10 -11ZM0 0L16 8L20 31ZM0 0L-20 31L0 19Z', ivory)
  star(37, -31, 12)
  star(0, 56, 14, gold)
}
function thread(b: Brush) {
  const { ctx, gold, ivory, deep, place, star, path } = b
  const segments = course(b)
  for (const curve of segments) {
    const { a, c, d } = curve
    const line = new Path2D()
    line.moveTo(a.x, a.y)
    line.bezierCurveTo(curve.b.x, curve.b.y, c.x, c.y, d.x, d.y)
    ctx.save()
    ctx.lineWidth = 13
    ctx.strokeStyle = mix(deep, 'transparent', 53)
    ctx.stroke(line)
    ctx.shadowBlur = 13 * ctx.getTransform().a
    ctx.shadowColor = gold
    ctx.strokeStyle = gold
    ctx.lineWidth = 7
    ctx.stroke(line)
    ctx.shadowBlur = 0
    ctx.strokeStyle = ivory
    ctx.lineWidth = 3
    ctx.stroke(line)
    ctx.restore()
    for (let j = 2; j < 22; j++) {
      const point = at(curve, j / 24)
      star(
        point.x + Math.sin(j * 34) * 18,
        point.y + Math.cos(j * 21) * 19,
        j % 5 === 0 ? 5 : 1.7,
        ivory,
      )
    }
    const right = at(curve, 0.51)
    const mid = at(curve, 0.5)
    place(
      mid.x,
      mid.y,
      1,
      () => {
        path('M-17 -14L15 0L-17 14L-9 0Z', ivory, deep, 3)
        star(-25, 0, 6)
      },
      Math.atan2(right.y - mid.y, right.x - mid.x),
    )
  }
  const start = segments[0]?.a,
    end = segments.at(-1)?.d
  if (start && end) {
    place(start.x, start.y, 0.75, () => marker(b, false))
    place(end.x, end.y, b.wide ? 0.9 : 1, () => marker(b, true))
  }
}

function number(b: Brush, n: number, time: string, label: string, span = 150) {
  const { place, deep, ivory, text, gradient, gold, line, star, path } = b
  const metal = gradient(0, -18, 0, 18, ivory, gold, b.p.tones.warning.base)
  const name = [time, label].filter(Boolean).join('  ·  ')
  const width = Math.min(span, Math.max(62, Array.from(name).length * 10.4 + 25))
  place(0, 0, 1, () => {
    const edge =
      'M-' +
      width +
      ' 0L-' +
      (width - 16) +
      ' -19H' +
      (width - 16) +
      'L' +
      width +
      ' 0L' +
      (width - 16) +
      ' 19H-' +
      (width - 16) +
      'Z'
    path(edge, deep, metal, 2)
    line('M-' + (width + 17) + ' 0H-' + width + ' M' + width + ' 0h17', metal, 1.6)
    star(width + 18, 0, 5, gold)
    const x = -width + 11
    place(x, 0, 1, () => {
      path('M-27 0L0 -26L27 0L0 26Z', metal, deep, 2)
      text(String(n).padStart(2, '0'), 0, 1, 18, deep, 32, 'center', 800, true, true)
    })
    text(name, 14, 1, 20, ivory, 2 * width - 48, 'center', 750, false, true)
  })
}

function landscapeStop(b: Brush, stop: Landing, n: number) {
  const { place, text, light, ivory, gold, fade, deep, ctx } = b
  island(b, stop.module, n)
  fade(0, 109, 256, 116, deep, 0.97)
  place(0, 55, 1, () => number(b, n, stop.time, stop.state))
  ctx.shadowColor = deep
  ctx.shadowBlur = 6 * ctx.getTransform().a
  const value = stop.value
  const detail = stop.detail
  const name = Array.from(stop.title)
  text(
    (name.length > 7 && value ? name.slice(0, 6).join('') + '…' : stop.title) +
      (value ? '   ' + value : ''),
    0,
    105,
    30,
    light,
    340,
    'center',
    850,
    false,
    !!value,
  )
  if (detail) text(detail, 0, 141, 22, ivory, 337, 'center', 650)
  if (stop.caption)
    text('✦ ' + stop.caption, 0, detail ? 170 : 144, 23, gold, 335, 'center', 750, false, true)
}

function picture(b: Brush, stop: Landing, n: number, pet: HTMLImageElement | null) {
  if (!stop.card) return
  const { ctx, deep, ivory, gold, gradient, fill, place, fade, text, star } = b
  ctx.translate(0, -14)
  const w = 175.5,
    h = 312
  fade(0, 7, 211, 242, deep, 0.91)
  fill(
    -w / 2 - 11,
    -h / 2 - 11,
    w + 22,
    h + 22,
    gradient(0, -172, 0, 164, ivory, gold, deep, gold, ivory),
  )
  fill(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, deep)
  place(-w / 2, -h / 2, 1, () => {
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    ctx.scale(w / 1080, h / 1920)
    paintReport(ctx, stop.card!.input, 'portrait', { mascotImg: pet, logoImg: b.logo })
  })
  place(-w / 2 - 8, -h / 2 - 8, 1, () => trim(b, w + 16, h + 16, 0.49))
  place(0, -165, 1, () => {
    star(0, 0, 17, gold)
    star(0, 0, 11, ivory)
  })
  place(0, 178, 1, () => number(b, n, stop.time, stop.title, 132))
  if (stop.caption) {
    fade(0, 220, 210, 50, deep, 1)
    text(stop.caption, 0, 217, 22, ivory, 314, 'center', 750, false, true)
  }
}

export function airship(b: Brush) {
  const { gold, ivory, deep, oval, path, gradient, line, p, fill } = b
  const red = p.tones.danger
  path('M-68 -15L-106 -42L-99 -6L-107 19L-63 6Z', red.base, deep, 3)
  for (const i of [-1, 1]) line('M' + i * 69 + ' -2L' + i * 27 + ' 57', ivory, 2.3)
  oval(0, -10, 89, 46, gradient(0, -55, 0, 36, ivory, red.base, red.ink), deep, 3)
  path('M-88 -10Q-51 -64 1 -55Q-25 -46 -38 -14L-33 25Q-70 18 -88 -10Z', ivory)
  path('M-10 -56Q-45 -28 -16 33H15Q-3 -14 25 -54Z', ivory)
  path('M39 -50Q18 -16 40 31L61 21Q40 -12 62 -42Z', ivory)
  line('M-90 -6Q-12 7 87 -7', deep, 2.7)
  for (let j = 0; j < 7; j++) oval(-68 + j * 22, -2, 3.1, 3.1, gold)
  path('M-52 43H42L64 33L52 54L26 69H-25Z', deep, gold, 3)
  fill(-23, 38, 54, 13, gold)
  for (let i = 0; i < 4; i++) fill(-14 + i * 12, 40, 6, 9, deep)
  b.star(78, -30, 11)
}

function airLog(b: Brush, stop: Extract<Stop, { kind: 'port' }>, n: number) {
  const { ctx, place, text, fade, line, ivory, light, gold, deep, oval, star } = b
  const rows = stop.entries.reduce((sum, e) => sum + (e.caption ? 2 : 1), 0)
  const base = 38 - (rows - 1) * 15
  const hasTime = stop.entries.some((e) => e.time)
  const hasTasks = stop.entries.some((e) => e.kind !== 'record')
  const maxTitle = Math.max(...stop.entries.map((e) => Array.from(e.title).length))
  const left = -Math.min(155, (maxTitle * 22 + (hasTime ? 89 : 0) + 30) / 2)
  fade(0, 35, 259, 106 + rows * 17, deep, 0.97)
  place(0, base - 93 + rows * 3.7, Math.min(1.08, 1.23 - rows * 0.078), () => airship(b))
  place(0, base - 5, 0.95, () => number(b, n, '', hasTasks ? '待办' : '打卡'))
  ctx.shadowColor = deep
  ctx.shadowBlur = 4 * ctx.getTransform().a
  let y = base + 40
  const x = left + (hasTime ? 92 : 0)
  if (rows > 1) line('M' + x + ' ' + y + 'v' + (rows - 1) * 30, mix(ivory, 'transparent', 50), 2)
  for (const row of stop.entries) {
    if (row.kind !== 'continued') {
      if (hasTime) text(row.time, x - 20, y, 20, ivory, 86, 'right', 700, true, true)
      const done = row.kind === 'completed'
      oval(x, y, 10, 10, done ? gold : deep, gold, 2)
      place(x, y, 1, () => {
        if (done) line('M-5 0L-1 4L6 -5', deep, 2.6)
        else if (row.kind === 'record') star(0, 0, 7)
        else line('M0 -5V5M-5 0H5', ivory, 2)
      })
    }
    text(row.title, x + 20, y, 22, row.important ? gold : light, 155 - x, 'left', 750, false, true)
    y += 30
    if (row.caption) {
      text('✦ ' + row.caption, x + 20, y, 19, gold, 155 - x, 'left', 700, false, true)
      y += 30
    }
  }
}

function drawStop(b: Brush, a: Anchor, s: Stop, style: Style, pet: HTMLImageElement | null) {
  b.place(a.x, a.y, a.scale, () => {
    if (s.kind === 'port') airLog(b, s, a.number)
    else if (style === 'gallery' && s.card) picture(b, s, a.number, pet)
    else landscapeStop(b, s, a.number)
  })
}

export function mapRoute(b: Brush, page: Volume, style: Style, pet: HTMLImageElement | null) {
  if (!page.stops.length) {
    b.place(b.w / 2, b.h * 0.48, b.wide ? 2.55 : 3.6, () => {
      airship(b)
      b.fade(0, 108, 160, 40, b.deep, 0.75)
      b.text('今日停泊', 0, 108, 22, b.light, 240)
    })
    return
  }
  thread(b)
  page.stops.forEach((s, i) => drawStop(b, b.anchors[i]!, s, style, pet))
}
