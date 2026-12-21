import { drawQrCode, wrapLines } from '@/features/checkin/share/poster/draw'
import { formatPosterDate } from '@/features/checkin/share/poster/model'
import { DEFAULT_PROMO_URL } from '@/features/checkin/share/report-poster'
import { type Brush, mix } from './brush'
import type { VisibleDay } from './model'
import type { Draft } from './schemas'
import { themes } from './scenery'

export function trim(b: Brush, w: number, h: number, size: number) {
  const { ctx, line, path, fill, ivory, deep, gradient, gold, p, star } = b
  const metal = gradient(0, 0, w, h, gold, ivory, p.tones.warning.base, ivory, gold, ivory)
  ctx.strokeStyle = metal
  ctx.lineWidth = 3 * size
  ctx.strokeRect(0, 0, w, h)
  ctx.lineWidth = size
  ctx.strokeRect(8 * size, 8 * size, w - 16 * size, h - 16 * size)
  for (const a of [1, -1])
    for (const d of [1, -1]) {
      ctx.save()
      ctx.translate(a === 1 ? 0 : w, d === 1 ? 0 : h)
      ctx.scale(a * size, d * size)
      for (let j = 0; j < 2; j++) {
        path('M-5 -5H93L70 3H39L19 23H-5Z', deep, gold, 2)
        path('M-5 -5H76L50 0H16L0 16Z', metal)
        path('M5 7H48Q38 10 34 16L15 32L6 28Z', metal)
        line('M18 35L42 14H65L73 8H161', metal, 1.6)
        star(79, 8, 5)
        path('M53 4L61 11L68 4L61 2Z', metal)
        ctx.transform(0, 1, 1, 0, 0, 0)
      }
      path('M-5 10L10 -5L26 10L10 26Z', deep, gold, 2)
      star(10, 10, 12, ivory)
      fill(9, 29, 2, 10, gold)
      ctx.restore()
    }
}
function compass(b: Brush) {
  const { place, ivory, gold, deep, p, oval, line, path, star, gradient } = b
  oval(0, 0, 57, 57, deep, gold, 2)
  oval(0, 0, 51, 51, 'transparent', ivory)
  for (let i = 0; i < 40; i++)
    place(
      0,
      0,
      1,
      () => line(i % 5 ? 'M0 -50V-46' : 'M0 -55V-39', gold, i % 5 ? 1 : 3),
      (i * Math.PI) / 20,
    )
  for (let i = 0; i < 8; i++)
    place(
      0,
      0,
      i % 2 ? 0.6 : 1,
      () => {
        path(
          'M0 -69L13 -12L0 0L-13 -12Z',
          gradient(0, -70, 0, 0, ivory, gold, p.tones.warning.base),
          deep,
          1.5,
        )
        path('M0 -67L0 0L-12 -12Z', ivory)
      },
      (i * Math.PI) / 4,
    )
  oval(0, 0, 14, 14, deep, gold, 3)
  star(0, 0, 10)
}

function stats(b: Brush, day: VisibleDay) {
  const { wide, w, light, gold, ivory, star, line, text, place } = b
  const scores = [
    ...(day.planned !== null && day.planned > 0
      ? [[day.done + ' / ' + day.planned, '目标达成']]
      : []),
    ...(day.completed !== null ? [[String(day.completed), '完成待办']] : []),
    ...(day.created !== null ? [[String(day.created), '新建待办']] : []),
    ...(day.streak ? [[day.streak + ' 天', '连续打卡']] : []),
  ]
  const start = wide ? Math.max(867, w - 68 - 252 * scores.length) : 65
  const space = (w - start - 65) / Math.max(scores.length, 1)
  scores.forEach(([n, label], i) => {
    place(start + space * (i + 0.5), wide ? 98 : 221, 1, () => {
      if (i) {
        place(-space * 0.5, 12, 1, () => {
          line('M0 -38V-11 M0 11V38', mix(ivory, 'transparent', 45), 1.5)
          star(0, 0, 7, gold)
        })
      }
      text(n!, 0, -3, wide ? 53 : 52, light, space - 15, 'center', 800, true)
      text(label!, 0, 46, wide ? 23 : 25, ivory, space - 15)
    })
  })
}
export function heading(b: Brush, day: VisibleDay, draft: Draft | null, folio: string) {
  const { wide, w, light, ivory, gold, deep, gradient, fill, text, place, line, ctx } = b
  fill(
    0,
    0,
    w,
    wide ? 285 : 376,
    gradient(0, 0, 0, wide ? 285 : 376, deep, mix(deep, 'transparent', 61), 'transparent'),
  )
  place(wide ? 127 : 125, 109, 0.89, () => compass(b), 0.25)
  const title = draft?.title.trim() || (day.badges.includes('今日全勤') ? '今日全勤' : '今日航迹')
  const meta = [formatPosterDate(day.date), day.nickname, themes[b.theme]]
    .filter(Boolean)
    .join('   /   ')
  text(meta, 207, 68, wide ? 24 : 25, ivory, wide ? 580 : 629, 'left')
  const size = Math.min(76, (wide ? 599 : 710) / Math.max(1, Array.from(title).length))
  ctx.save()
  ctx.translate(202, 129)
  ctx.transform(1, 0, -0.085, 1, 0, 0)
  ctx.letterSpacing = '3px'
  text(title, 0, 4, size, deep, wide ? 600 : 735, 'left', 900, false, true)
  text(
    title,
    0,
    0,
    size,
    gradient(0, -28, 0, 44, light, ivory, gold),
    wide ? 600 : 735,
    'left',
    900,
    false,
    true,
  )
  ctx.restore()
  stats(b, day)
  if (folio) text(folio, wide ? 798 : w - 67, wide ? 66 : 70, 19, gold, 122, 'right', 750, true)
  const y = wide ? 189 : 305
  place(0, y, 1, () => {
    line('M67 0H' + (w - 67), mix(ivory, 'transparent', 45), 1.2)
    for (const x of [68, w / 2, w - 68]) b.star(x, 0, x === w / 2 ? 10 : 6)
  })
}

export function signature(
  b: Brush,
  day: VisibleDay,
  draft: Draft | null,
  pet: HTMLImageElement | null,
) {
  const {
    wide,
    w,
    h,
    ctx,
    deep,
    gold,
    light,
    ivory,
    gradient,
    fill,
    place,
    oval,
    line,
    text,
    star,
    fonts,
  } = b
  const y = h - (wide ? 186 : 261)
  fill(
    0,
    y - 14,
    w,
    h - y + 14,
    gradient(0, y - 14, 0, y + 80, 'transparent', mix(deep, 'transparent', 93), deep, deep),
  )
  place(0, y, 1, () => {
    line('M67 0H' + (w - 67), gold, 1.8)
    for (const x of [68, w / 2, w - 68]) star(x, 0, 8)
  })
  const x = pet ? (wide ? 265 : 235) : 75,
    qr = wide ? 99 : 123
  if (pet)
    place(wide ? 152 : 132, y + (wide ? 76 : 103), wide ? 1 : 0.91, () => {
      for (const mirror of [1, -1]) {
        ctx.save()
        ctx.scale(mirror, 1)
        for (let j = 0; j < 3; j++)
          place(51, j * 15 - 16, 1 - j * 0.14, () =>
            b.path('M0 0Q25 0 44 -23Q39 2 0 21Z', ivory, gold, 2),
          )
        ctx.restore()
      }
      oval(0, 0, 62, 62, deep, gold, 3)
      oval(0, 0, 55, 55, ivory, gold, 2)
      ctx.drawImage(pet, -56, -56, 112, 112)
      star(0, 57, 11)
    })
  const width = w - x - qr - 115
  const top =
    draft?.message.trim() ||
    day.badges.filter((name) => name !== '今日全勤').join('    ·    ') ||
    (day.completed || day.done ? '今日足迹' : '给今天留一片云')
  const info = day.metrics.join('    ·    ')
  const rowY = y + (wide ? 31 : 41)
  text(
    top,
    x,
    rowY + (draft?.summary ? 0 : 11),
    wide ? 31 : 34,
    gold,
    width,
    'left',
    800,
    false,
    true,
  )
  if (draft?.summary) {
    const size = wide ? 24 : 23
    ctx.font = '600 ' + size + 'px ' + fonts.sans
    wrapLines(ctx, draft.summary, width, wide ? 2 : 3).forEach((s, i) =>
      text(s, x, rowY + 42 + i * 30, size, light, width, 'left', 600, false, true),
    )
    if (info) text(info, x, y + (wide ? 130 : 184), wide ? 20 : 23, ivory, width, 'left')
  } else {
    text(info || 'DayDayOn', x, rowY + 62, wide ? 29 : 32, light, width, 'left', 700)
  }
  drawQrCode(ctx, DEFAULT_PROMO_URL, w - qr - 78, y + 13, qr, b.p.foreground)
  text('DayDayOn', w - 78 - qr * 0.5, y + qr + 31, 22, ivory, qr + 26, 'center', 750, true)
  text(
    '估算仅供参考 · 非医疗建议',
    wide ? w - 205 : w - 78,
    wide ? h - 58 : h - 63,
    wide ? 17 : 19,
    mix(ivory, 'transparent', 74),
    315,
    'right',
    500,
  )
}
