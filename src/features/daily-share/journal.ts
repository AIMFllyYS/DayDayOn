import { moduleMeta } from '@/components/ui/tone'
import { drawQrCode, hashSeed, seededRandom, wrapLines } from '@/features/checkin/share/poster/draw'
import { formatPosterDate } from '@/features/checkin/share/poster/model'
import { DEFAULT_PROMO_URL, paintReport } from '@/features/checkin/share/report-poster'
import { mix, type Brush } from './brush'
import { island } from './islands'
import { airship } from './route'
import { backdrop, themes } from './scenery'
import type { VisibleDay } from './model'
import type { Stop, Volume } from './pages'
import type { Draft } from './schemas'

type Landing = Extract<Stop, { kind: 'island' }>

function sheet(b: Brush, seed: number, cols: number, rows: number) {
  const { w, h, p, fill, ctx, oval, gradient, wide, line, place, path } = b
  const r = seededRandom(seed)
  const paper = p.background,
    edge = p.borderStrong
  fill(0, 0, w, h, p.primary.ink)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(12, 12, w - 24, h - 24, 24)
  ctx.clip()
  fill(0, 0, w, h, paper)
  ctx.save()
  ctx.globalAlpha = 0.24
  backdrop(b, seed, true)
  ctx.restore()
  fill(
    0,
    0,
    w,
    h,
    gradient(
      0,
      0,
      0,
      h,
      mix(paper, 'transparent', 75),
      mix(paper, 'transparent', 86),
      mix(paper, 'transparent', 90),
      mix(paper, 'transparent', 77),
    ),
  )
  for (let x = 34; x < w; x += 22)
    for (let y = 14; y < h; y += 22) oval(x, y, 1.15, 1.15, mix(p.muted, 'transparent', 16))
  for (let j = 0; j < 1700; j++) {
    fill(w * r(), h * r(), r() * 4, 1, mix(p.primary.base, 'transparent', 10))
  }
  const top = wide ? 185 : 302,
    bottom = h - (wide ? 144 : 214)
  for (let i = 1; i < cols; i++) {
    const x = 36 + ((w - 72) * i) / cols
    fill(
      x - 38,
      top,
      76,
      bottom - top,
      gradient(
        x - 38,
        0,
        x + 38,
        0,
        mix(paper, 'transparent', 1),
        mix(p.muted, 'transparent', 7),
        mix(p.surface, 'transparent', 77),
        mix(paper, 'transparent', 1),
      ),
    )
    fill(x, top, 1.7, bottom - top, mix(p.primary.base, 'transparent', 18))
  }
  ctx.setLineDash([4, 9])
  for (let i = 0; i <= rows; i++) {
    const y = top + (i * (bottom - top)) / rows
    line('M42 ' + y + 'H' + (w - 42), edge, i === 0 || i === rows ? 3 : 1.8)
  }
  ctx.setLineDash([])
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      place(sx === 1 ? 25 : w - 25, sy === 1 ? 25 : h - 25, 1, () => {
        ctx.scale(sx, sy)
        path('M-13 -14H73L-13 72Z', p.primary.soft)
        line('M-9 52L52 -9', p.primary.base, 2)
        b.star(9, 9, 11, p.primary.base)
      })
    }
  ctx.restore()
  ctx.save()
  ctx.strokeStyle = p.primary.base
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(24, 24, w - 48, h - 48, 17)
  ctx.stroke()
  ctx.restore()
}

function banner(
  b: Brush,
  day: VisibleDay,
  draft: Draft | null,
  pet: HTMLImageElement | null,
  folio: string,
) {
  const { w, wide, p, place, text, oval, star, ctx, path, light, gold, line } = b
  const ink = p.primary.ink
  const title = draft?.title.trim() || (day.badges.includes('今日全勤') ? '今日全勤' : '我的一天')
  const first = wide ? 248 : 246
  place(134, 106, 1, () => {
    oval(0, 0, 67, 67, p.surface, p.primary.base, 3)
    oval(0, 0, 60, 60, p.tones.diet.soft, p.tones.diet.base, 2)
    if (pet) ctx.drawImage(pet, -63, -61, 126, 126)
    else b.place(0, 0, 0.55, () => airship(b))
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      for (let j = 0; j < 5; j++)
        place(0, 0, 1, () => path('M50 42Q48 67 74 71Q70 50 50 42', gold, ink, 1.6), -j * 0.19)
      ctx.restore()
    }
    star(-64, -46, 10, gold)
    star(73, -15, 13, gold)
  })
  const max = wide ? 511 : 598
  text(
    [formatPosterDate(day.date), day.nickname, themes[b.theme]].filter(Boolean).join('   ·   '),
    first,
    65,
    23,
    p.muted,
    max,
    'left',
  )
  ctx.save()
  ctx.translate(first, 128)
  ctx.transform(1, 0, -0.062, 1, 0, 0)
  const width = Math.min(max - 4, Array.from(title).length * 76)
  path(
    'M-6 16 Q' +
      width * 0.6 +
      ' 5 ' +
      width +
      ' 9L' +
      (width + 11) +
      ' 29Q' +
      width * 0.5 +
      ' 22 -4 34Z',
    p.tones.diet.base,
  )
  text(title, 0, 3, 72, light, max, 'left', 900, false, true)
  text(title, 0, 0, 72, ink, max, 'left', 900, false, true)
  ctx.restore()
  const scores = [
    ...(day.planned ? [[day.done + ' / ' + day.planned, '目标达成']] : []),
    ...(day.completed !== null ? [[String(day.completed), '完成待办']] : []),
    ...(day.created !== null ? [[String(day.created), '新建待办']] : []),
    ...(day.streak ? [[day.streak + ' 天', '连续打卡']] : []),
  ]
  const left = wide ? 817 : 56
  const space = (w - left - 62) / Math.max(1, scores.length)
  scores.forEach(([big, label], i) =>
    place(left + (i + 0.5) * space, wide ? 91 : 220, 1, () => {
      if (i) {
        place(-space / 2, 10, 1, () => {
          star(0, 0, 8, p.primary.base)
          line('M0 -35V-14 M0 14V35', p.borderStrong, 2)
        })
      }
      text(big!, 0, 0, 54, ink, space - 14, 'center', 800, true, true)
      text(label!, 0, 47, 23, p.foreground, space - 12)
    }),
  )
  if (!wide)
    place(
      w - 130,
      112,
      1,
      () => {
        const tone = p.tones.custom.ink
        ctx.save()
        ctx.globalAlpha = 0.78
        ctx.setLineDash([3, 5])
        oval(0, 0, 54, 54, p.background, tone, 3)
        ctx.setLineDash([])
        oval(0, 0, 48, 48, p.background, tone, 1.7)
        text('DayDayOn', 0, -20, 15, tone, 79, 'center', 750, true)
        text(day.date.slice(5).replace('-', '.'), 0, 3, 25, tone, 88, 'center', 800, true)
        for (let j = 0; j < 3; j++) star(j * 16 - 16, 27, j === 1 ? 9 : 6, tone)
        for (let j = 0; j < 3; j++)
          place(-102, -31 + j * 14, 1, () => line('M0 0Q12 -9 26 0T56 0', tone, 2.4))
        ctx.restore()
      },
      -0.2,
    )
  if (folio) text(folio, wide ? 791 : w - 261, wide ? 150 : 152, 19, ink, 124, 'right')
}

function photo(b: Brush, s: Landing, pet: HTMLImageElement | null, height: number) {
  if (!s.card) return
  const { ctx, p, place, path, fill, gradient, oval } = b
  const w = (height * 9) / 16,
    h = height
  const tint = p.tones[s.module]
  // 原卡按输出像素比例直接重绘。边框与胶带只覆盖照片白边，内容不裁切。
  place(-w / 2, -h / 2, 1, () => {
    ctx.save()
    const unit = Math.hypot(ctx.getTransform().a, ctx.getTransform().b)
    ctx.shadowBlur = 12 * unit
    ctx.shadowColor = mix(p.foreground, 'transparent', 32)
    ctx.shadowOffsetY = 6 * unit
    ctx.shadowOffsetX = 3 * unit
    fill(-10, -10, w + 20, h + 20, p.surface)
    ctx.restore()
    ctx.strokeStyle = tint.ink
    ctx.lineWidth = 1.5
    ctx.strokeRect(-6, -6, w + 12, h + 12)
    place(0, 0, w / 1080, () => {
      ctx.beginPath()
      ctx.rect(0, 0, 1080, 1920)
      ctx.clip()
      paintReport(ctx, s.card!.input, 'portrait', { mascotImg: pet, logoImg: b.logo })
    })
    for (const x of [0, w])
      for (const y of [0, h]) {
        place(x, y, 1, () => {
          ctx.scale(x === 0 ? 1 : -1, y === 0 ? 1 : -1)
          path('M-11 15V-11H15L9 -4H-4V9Z', gradient(0, -11, 0, 15, tint.ink, tint.base, tint.ink))
          oval(-6, -6, 2.6, 2.6, p.tones.diet.soft)
        })
      }
    place(
      w * 0.5,
      -10,
      1,
      () => {
        ctx.globalAlpha = 0.85
        path('M-42 -9H42L39 -5L43 0L40 5L43 9H-42L-39 4L-43 0L-39 -4Z', tint.base)
        for (let i = -35; i < 38; i += 12) b.line('M' + i + ' 7l8 -14', tint.soft, 3)
      },
      -0.045,
    )
  })
}

function souvenir(b: Brush, s: Landing, n: number, pet: HTMLImageElement | null) {
  const { p, wide, place, text, line, star, ctx } = b
  const tone = p.tones[s.module]
  const plate = {
    ...b,
    deep: p.primary.ink,
    land: p.primary.base,
    sky: p.primary.soft,
    glow: p.tones.study.base,
    fade: () => {},
  }
  if (s.card)
    place(wide ? 153 : 118, 1, 1, () => photo(b, s, pet, wide ? 295 : 332), n % 2 ? 0.038 : -0.041)
  const x = s.card ? (wide ? -107 : -115) : 0
  place(x, 0, 1, () => {
    const width = wide ? 297 : 218
    const label = [
      String(n).padStart(2, '0'),
      moduleMeta[s.module].label,
      s.time,
      s.state === '已达标' ? '' : s.state,
    ]
      .filter(Boolean)
      .join('   ')
    const top = wide ? -150 : -187
    text(label, 0, top, 22, tone.ink, width, 'center', 800, false, true)
    place(0, wide ? -32 : -44, wide ? 0.593 : 0.655, () => island(plate, s.module, n))
    const baseline = wide ? 34 : 40
    text(s.title, 0, baseline, wide ? 30 : 32, p.foreground, width, 'center', 850)
    text(
      s.value || s.state,
      0,
      baseline + 43,
      wide ? 36 : 37,
      tone.ink,
      width,
      'center',
      800,
      false,
      true,
    )
    const desc = s.detail.replaceAll(' · ', '·')
    if (desc)
      text(
        desc,
        0,
        baseline + 80,
        wide ? 21 : 22,
        p.muted,
        width,
        'center',
        650,
        false,
        Array.from(desc).length <= 20,
      )
    if (s.caption) {
      text(s.caption, 0, baseline + 115, 21, p.primary.ink, width, 'center', 750, false, true)
      ctx.save()
      ctx.setLineDash([2, 5])
      line('M-85 ' + (baseline + 132) + 'q89 4 170 0', tone.base, 2)
      ctx.restore()
    }
    star(-width * 0.38, baseline - 58, 9, tone.base)
  })
}

function checklist(b: Brush, stop: Extract<Stop, { kind: 'port' }>) {
  const { p, wide, line, oval, text, place, ctx, fill, star } = b
  const left = wide ? -224 : -189,
    top = wide ? -145 : -187
  const height = wide ? 31 : 39
  const total = stop.entries.reduce((a, e) => a + 1 + Number(!!e.caption), 0)
  const timed = stop.entries.some((e) => e.time)
  const type = stop.entries.some((e) => e.kind === 'record') ? '沿途记录' : '待办清单'
  place(0, total < 6 ? (6 - total) * height * 0.35 : 0, 1, () => {
    text(type, left, top, 32, p.primary.ink, 250, 'left', 850)
    star(left + 154, top - 1, 12, b.gold)
    let y = top + 49
    for (const item of stop.entries) {
      line('M' + left + ' ' + (y + height * 0.51) + 'H' + -left, p.borderStrong, 1.3)
      if (item.kind !== 'continued') {
        const done = item.kind === 'completed'
        const col = done ? p.tones.exercise : p.tones.study
        oval(left + 11, y, 11, 11, col.soft, col.ink, 1.8)
        place(left + 11, y, 1, () => {
          if (done) line('M-6 0L-1 5L8 -6', col.ink, 3)
          else if (item.kind === 'created') line('M-6 0H6M0 -6V6', col.ink, 2.3)
          else star(0, 0, 7, col.ink)
        })
        if (timed) text(item.time, left + 37, y, 22, p.muted, 87, 'left', 700, true, true)
      }
      const x = left + (timed ? 133 : 41)
      if (item.important)
        fill(x - 3, y + 1, Math.min(-left - x, item.title.length * 23), 11, p.tones.diet.soft)
      text(
        item.title,
        x,
        y,
        23,
        p.foreground,
        -left - x,
        'left',
        item.important ? 850 : 630,
        false,
        true,
      )
      y += height
      if (item.caption) {
        text(
          '✦ ' + item.caption,
          left + 36,
          y,
          20,
          p.primary.ink,
          -2 * left - 36,
          'left',
          650,
          false,
          true,
        )
        y += height
      }
    }
    ctx.save()
    if (total <= 4) place(0, Math.min(-top - 40, y + 37), 0.66, () => airship(b), -0.13)
    ctx.restore()
  })
}

function pageHasActivity(day: VisibleDay) {
  return day.events.length || day.goals.length || day.completed || day.created
}
function imprint(b: Brush, day: VisibleDay, draft: Draft | null) {
  const { w, h, wide, p, fonts, ctx, text } = b
  const size = wide ? 86 : 115
  const x = 73,
    y = h - (wide ? 108 : 173)
  const area = w - 154 - size
  const headline =
    draft?.message ||
    [...day.badges, ...day.metrics].join('   ·   ') ||
    (pageHasActivity(day) ? '今日足迹' : '今日留白')
  text(headline, x, y, wide ? 27 : 29, p.primary.ink, area, 'left', 800, false, true)
  if (draft?.summary) {
    ctx.font = '600 21px ' + fonts.sans
    const copyWidth = wide ? area - 645 : area
    wrapLines(ctx, draft.summary, copyWidth, wide ? 2 : 3).forEach((s, i) =>
      text(s, x, y + 34 + i * 25, 21, p.foreground, copyWidth, 'left', 600, false, true),
    )
  }
  const sub = ['DayDayOn', ...(draft ? day.metrics : []), '估算仅供参考，非医疗建议'].join(
    '     ·     ',
  )
  text(
    sub,
    wide && draft?.summary ? w - size - 86 : x,
    h - 49,
    wide ? 18 : 19,
    p.muted,
    wide && draft?.summary ? 620 : area,
    wide && draft?.summary ? 'right' : 'left',
    650,
  )
  drawQrCode(ctx, DEFAULT_PROMO_URL, w - 65 - size, h - size - (wide ? 39 : 48), size, p.foreground)
}

export function journal(
  b: Brush,
  page: Volume,
  day: VisibleDay,
  draft: Draft | null,
  pet: HTMLImageElement | null,
  folio: string,
) {
  const { wide, w, h, place } = b
  const n = page.stops.length
  const columns = wide ? (n === 4 ? 2 : Math.min(3, n)) : n <= 3 ? 1 : 2
  const rows = Math.ceil(n / Math.max(1, columns)) || 1
  sheet(b, hashSeed(day.date), Math.max(1, columns), rows)
  banner(b, day, draft, pet, folio)
  const top = wide ? 185 : 302
  const cellW = (w - 72) / Math.max(1, columns)
  const cellH = (h - top - (wide ? 144 : 214)) / rows
  const scale = Math.min(cellW / (wide ? 562 : 486), cellH / (wide ? 366 : 445))
  page.stops.forEach((stop, i) => {
    const row = Math.floor(i / columns),
      col = i % columns
    const x = 36 + cellW * (col + 0.5),
      y = top + cellH * (row + 0.5)
    const lastPair = i === n - 1 && n % columns !== 0
    if (lastPair && stop.kind === 'port') {
      place(x + cellW / 2, y, scale, () => checklist(b, stop))
      return
    }
    if (lastPair) {
      const cx = x + cellW
      place(cx, y, scale, () => {
        place(0, -25, 1.32, () => airship(b), -0.13)
        b.text('今天的足迹', 0, 106, 29, b.p.primary.ink, 320)
      })
    }
    place(x, y, scale, () => {
      if (stop.kind === 'island') souvenir(b, stop, page.offset + i + 1, pet)
      else checklist(b, stop)
    })
  })
  if (!n) {
    place(w * 0.5, h * 0.5, wide ? 2.8 : 3.3, () => airship(b), -0.09)
    b.text('今天，留一点空白。', w / 2, h * 0.5 + 305, 40, b.p.primary.ink, 650)
  }
  imprint(b, day, draft)
}
