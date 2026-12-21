import { seededRandom } from '@/features/checkin/share/poster/draw'
import { readPaletteFromDom } from '@/features/checkin/share/poster/palette'
import { brush, mix, type Brush } from './brush'
import { mapLayout } from './layout'

export const themes = {
  night: '星轨山谷',
  dawn: '落日群峰',
  meadow: '风车草甸',
  island: '鲸湾灯塔',
  bloom: '樱花小径',
  snow: '雪国木屋',
}
export type Theme = keyof typeof themes

function cloud(b: Brush, x: number, y: number, s: number, r: () => number) {
  const { place, oval, ivory, sky, ctx, gradient, line } = b
  place(x, y, s, () => {
    const shade = gradient(
      0,
      -74,
      0,
      25,
      mix(ivory, sky, 61),
      mix(ivory, sky, 23),
      mix(ivory, sky, 12),
    )
    ctx.globalAlpha *= 0.47
    for (let j = -4; j <= 4; j++) {
      const rad = (1 - Math.abs(j) / 5) * (28 + 45 * r())
      oval(j * 33, 4, rad * 1.6, rad, shade)
    }
    oval(0, 9, 201, 14, shade)
    line('M-216 12Q-126 5 -74 14 M42 21H154', ivory, 1.4)
  })
}

function summit(
  b: Brush,
  x: number,
  y: number,
  height: number,
  side: string,
  light: string,
  r: () => number,
) {
  const { place, path } = b
  place(x, y, height / 200, () => {
    path('M-280 227L-138 106L-118 102L-61 62L-53 50L0 0L24 17L61 68L80 72L102 106L242 227Z', side)
    path('M0 0L-23 58L-76 125L-60 86L-122 128L-49 47Z', light)
    path('M4 5L20 29L28 59L57 99L35 81L20 58Z', mix(light, side, 50))
    for (let i = 0; i < 6; i++)
      place(-r() * 102, 66 + r() * 86, r() + 0.19, () => path('M0 0L-31 43L-16 17Z', light))
  })
}

export function pine(b: Brush, x: number, y: number, s: number, dark: string, bright: string) {
  b.place(x, y, s, () => {
    b.fill(-2, -14, 4, 16, dark)
    b.path(
      'M0 -71L-12 -46L-7 -49L-18 -30L-12 -33L-23 -9L-1 -4L24 -11L13 -32L18 -30L8 -49L12 -47Z',
      dark,
    )
    b.path(
      'M0 -71L-12 -46L-7 -49L-18 -30L-12 -33L-23 -9L-6 -15L-2 -29L-9 -24L0 -44L-5 -42Z',
      bright,
    )
  })
}

function horizon(b: Brush, r: () => number) {
  const { w, h, theme, land, light, glow, deep, sky, ivory, gradient, fill, ctx, oval } = b
  for (let j = 0; j < 4; j++) {
    const low = h * (0.7 + j * 0.079)
    const side = mix(land, j < 2 ? glow : deep, j === 0 ? 50 : j === 1 ? 75 : j === 2 ? 82 : 38)
    const shine = mix(light, side, theme === 'snow' ? 75 - j * 12 : 32 - j * 6)
    const hills = theme === 'bloom' || theme === 'meadow'
    for (let x = -100; x < w + 200; x += h * 0.115) {
      const height = (0.05 + r() * 0.18 + Math.abs(x / w - 0.5) * 0.12) * h
      if (hills) oval(x, low + 20, height * 1.63, height, side)
      else summit(b, x, low - height, height, side, shine, r)
    }
    fill(0, low, w, h - low, side)
    if (theme === 'island') break
    if (j > 1)
      for (let i = 0; i < 200; i++) {
        const x = r() * w
        pine(
          b,
          x,
          low - h * (0.04 + 0.09 * Math.cos((x / w) * 7 + 0.7 * j)),
          (0.4 + r() * 1.26) * (j - 1),
          side,
          mix(side, shine, 85),
        )
      }
  }
  if (theme === 'island') {
    const opacity = ctx.globalAlpha
    fill(0, h * 0.63, w, h * 0.37, gradient(0, h * 0.63, 0, h, glow, land, sky, deep))
    for (let i = 0; i < 650; i++) {
      ctx.globalAlpha = opacity * (0.1 + r() * 0.45)
      fill(w * r(), (0.63 + r() * 0.35) * h, r() * 67 + 3, 1 + r() * 3, ivory)
    }
    ctx.globalAlpha = opacity
  }
}

function landmark(b: Brush, r: () => number) {
  const {
    theme,
    w,
    h,
    wide,
    deep,
    land,
    gold,
    ivory,
    sky,
    glow,
    p,
    place,
    path,
    line,
    oval,
    fill,
    ctx,
  } = b
  const dark = mix(land, deep, 30)
  // 远岸剪影，前景由当天的里程碑占据。
  place(w * 0.86, h * 0.756, wide ? 1.28 : 1.55, () => {
    if (theme === 'island' || theme === 'meadow') {
      path('M-92 60L-55 3L4 -15L101 24L157 79Z', dark)
      path('M-27 0L-16 -119H14L30 0Z', ivory)
      path('M0 0V-119H16L30 0Z', glow)
      if (theme === 'island') {
        path('M-21 -71H21L24 -46H-24Z', p.tones.custom.ink)
        fill(-22, -145, 44, 28, gold)
        path('M-31 -145L0 -175L32 -145ZM-30 -120H30V-111H-30Z', dark)
        path('M-20 -136L-470 -186V-93L-20 -128Z', mix(ivory, 'transparent', 29))
      } else {
        path('M-34 -115L-6 -161L36 -115Z', dark)
        for (let i = 0; i < 4; i++)
          place(0, -114, 1, () => path('M-2 0L3 -102H20V-31L3 0Z', ivory), (i * Math.PI) / 2 + 0.5)
        oval(0, -114, 9, 9, dark)
      }
    }
    if (theme === 'snow') {
      path('M-80 0V-83L-38 -132H41L87 -74V0Z', dark)
      path('M-99 -75L-43 -139H41L94 -80L3 -75L-44 -117L-81 -75Z', ivory)
      for (let i = -65; i < 80; i += 36) fill(i, -59, 20, 28, gold)
    }
  })
  if (theme === 'bloom') {
    for (const flip of [1, -1])
      place(flip === 1 ? 0 : w, h * 0.76, 1, () => {
        ctx.scale(flip, 1)
        path('M-80 410Q148 -78 -42 -310L58 -189L184 -240L55 -153Q103 10 18 376Z', deep)
        for (let i = 0; i < 180; i++) {
          const x = r() * 318
          oval(
            x,
            -171 - x * 0.3 - r() * 112,
            r() * 34,
            r() * 35,
            [glow, p.tones.custom.soft, sky][i % 3]!,
          )
        }
      })
  }
  if (theme === 'night' || theme === 'dawn') {
    for (let i = 0; i < 148; i++) {
      const x = r() * w,
        y = (0.747 + 0.046 * Math.cos((x / w) * 9) + 0.036 * r()) * h
      const k = 6 + r() * 16
      fill(x, y, k, h - y, dark)
      line('M' + x + ' ' + y + 'l' + k / 2 + ' -11l' + k / 2 + ' 11', dark, 4)
      for (let j = 0; j < 3; j++) fill(x + 2, y + 4 + j * 5, 2, 2, gold)
    }
  }
}

export function backdrop(b: Brush, seed = 0, thumbnail = false) {
  const {
    w,
    h,
    theme,
    sky,
    land,
    glow,
    deep,
    ivory,
    gold,
    light,
    ctx,
    wide,
    gradient,
    fade,
    oval,
    fill,
    star,
    place,
    line,
    path,
  } = b
  const r = seededRandom(617 + seed)
  const opacity = ctx.globalAlpha
  const sunX = wide ? w * (theme === 'dawn' ? 0.315 : 0.683) : w * 0.786
  const sunY = wide ? h * 0.335 : h * 0.237
  const moon = theme === 'night'
  fill(0, 0, w, h, gradient(0, 0, 0, h, deep, sky, mix(glow, sky, 48), glow, land, deep))
  fade(sunX, sunY, w * 0.52, h * 0.44, moon ? glow : ivory, 0.84)
  const radius = Math.min(w, h) * (moon ? 0.071 : 0.109)
  for (let i = 1; i < 4; i++)
    oval(
      sunX,
      sunY,
      radius * (1.12 + i * 0.22),
      radius * (1.12 + i * 0.22),
      mix(ivory, 'transparent', 4),
      mix(ivory, 'transparent', 17),
    )
  oval(sunX, sunY, radius, radius, ivory)
  if (moon)
    oval(
      sunX - radius * 0.34,
      sunY - radius * 0.27,
      radius * 0.94,
      radius * 0.94,
      mix(glow, sky, 72),
    )
  for (let i = 0; i < 21; i++) cloud(b, w * r(), h * (0.27 + 0.43 * r()), 0.32 + r() * 1.48, r)
  horizon(b, r)
  landmark(b, r)
  if (!thumbnail) {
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
        mix(deep, 'transparent', 45),
        mix(deep, 'transparent', 28),
        mix(deep, 'transparent', 35),
        mix(deep, 'transparent', 5),
        deep,
      ),
    )
    // 星盘以整张图为单位，横竖版中保持正圆。
    place(w / 2, h * 0.5, 1, () => {
      for (const radius of [432, 442, 463, 656]) {
        oval(0, 0, radius, radius, 'transparent', mix(ivory, 'transparent', 15), 1.4)
      }
      for (let j = 0; j < 144; j++)
        place(
          0,
          0,
          1,
          () => line(j % 6 ? 'M0 -441V-448' : 'M0 -430V-463', mix(ivory, 'transparent', 22), 1.6),
          (j * Math.PI) / 72,
        )
    })
  }
  for (let i = 0; i < 960; i++) {
    const x = r() * w,
      y = r() * h
    if (theme === 'bloom' && i % 7 === 0) {
      place(
        x,
        y,
        0.28 + r() * 0.8,
        () => path('M0 0Q-13 -16 1 -20Q11 -9 0 0', mix(glow, ivory, 42)),
        r() * 7,
      )
      continue
    }
    ctx.globalAlpha = opacity * (0.15 + 0.73 * r())
    const size = (theme === 'snow' ? 3 : 1.68) * r() + 0.4
    oval(x, y, size, size, light)
    if (!(i % 39)) star(x, y, 4 + r() * 8, i % 2 ? gold : ivory)
    ctx.globalAlpha = opacity
  }
  if (moon || theme === 'snow')
    for (let i = 0; i < 7; i++) {
      place(
        w * r(),
        h * 0.45 * r(),
        0.25 + r() * 0.75,
        () => {
          path('M0 0L360 -4V4Z', gradient(0, 0, 360, 0, 'transparent', light))
          star(360, 0, 8)
        },
        -0.54,
      )
    }
}
export function landscape(ctx: CanvasRenderingContext2D, theme: Theme, p = readPaletteFromDom()) {
  ctx.save()
  try {
    backdrop(
      brush(ctx, mapLayout({ stops: [], offset: 0 }, 'landscape', 'islands'), theme, p),
      0,
      true,
    )
  } finally {
    ctx.restore()
  }
}
