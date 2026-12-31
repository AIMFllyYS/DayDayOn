import { seededRandom } from '@/features/checkin/share/poster/draw'
import type { ModuleTone } from '@/components/ui/tone'
import { mix, type Brush } from './brush'
import { pine } from './scenery'

function rock(b: Brush, seed: number) {
  const { path, place, oval, fill, gradient, line, ivory, land, sky, deep, glow, gold, p, theme } =
    b
  const r = seededRandom(seed + 102)
  const top =
    theme === 'snow'
      ? p.tones.study.soft
      : theme === 'bloom'
        ? p.tones.custom.soft
        : p.tones.exercise.base
  const moss = theme === 'snow' ? p.tones.study.base : p.tones.success.ink
  const cliff = gradient(-120, 0, 126, 0, land, deep, sky, deep)
  path(
    'M-137 -9L-114 25L-89 30L-82 44L-40 50L-26 69L21 58L39 70L60 44L100 37L141 -7Z',
    cliff,
    deep,
    3,
  )
  for (let i = 0; i < 16; i++) {
    const x = -130 + i * 16,
      y = 47 - Math.abs(x) * 0.28
    place(x, y, 1, () => {
      const len = 4 + r() * 23
      path('M-11 -36L-7 4L1 ' + len + 'L12 -8L9 -33Z', mix(deep, land, 32 + r() * 68))
      path('M-11 -36L-7 4L1 ' + len + 'L-2 -32Z', mix(sky, deep, 45 + r() * 41))
      if (i % 2) fill(3, 0, 1, 5 + r() * 15, glow)
    })
  }
  for (const x of [-158, -114, 109, 149])
    place(x, 23 + r() * 48, 0.2 + r() * 0.6, () => {
      path('M-13 -5L3 -14L19 -5L6 18Z', deep)
      path('M-13 -5L3 -14L19 -5L3 -2Z', glow)
    })
  for (const x of [64, 78, 86]) {
    const end = r() * 48 + 62
    fill(
      x,
      3,
      11,
      end,
      gradient(
        0,
        4,
        0,
        end,
        p.tones.study.soft,
        p.tones.study.base,
        mix(p.tones.study.base, 'transparent', 1),
      ),
    )
    line('M' + x + ' 4v' + end * 0.59, ivory, 1.4)
  }
  oval(0, -4, 141, 33, moss, deep, 4)
  oval(0, -11, 140, 31, gradient(-140, -10, 138, 7, ivory, top, moss), top, 3)
  for (let i = 0; i < 110; i++) {
    const a = r() * Math.PI,
      x = Math.cos(a) * 135,
      y = Math.sin(a) * 28 - 9
    if (x > 58 && x < 92) continue
    oval(x, y, 2 + 7 * r(), r() * 8 + 3, mix(top, moss, 40 + 55 * r()))
    if (i % 2 === 1) oval(x, y - 3, 1.9, 1.9, r() > 0.5 ? gold : ivory)
  }
  for (const dir of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = dir * (79 + j * 14)
      if (theme === 'bloom') {
        fill(x, -42, 4, 37, deep)
        oval(x, -47, 14, 17, j % 2 ? glow : p.tones.custom.base)
      } else
        pine(
          b,
          x,
          -6 - r() * 12,
          0.34 + r() * 0.58 - (j === 3 ? 0.18 : 0),
          deep,
          mix(moss, ivory, 76),
        )
    }
  }
}

function observatory(b: Brush) {
  const { place, fill, oval, gradient, path, line, star, ivory, deep, gold, light, p, fade } = b
  const purple = p.tones.sleep,
    blue = p.tones.study
  fade(-31, -89, 120, 96, gold, 0.76)
  path(
    'M-2 -147A60 60 0 1 0 12 -53A54 54 0 0 1 -2 -147',
    gradient(-88, -133, 0, -43, ivory, gold, ivory),
    light,
    2,
  )
  for (let i = 0; i < 3; i++) star(-28 + i * 17, -105 - (i % 2) * 19, 5 + i * 2)
  oval(8, -26, 79, 19, deep)
  fill(-45, -64, 116, 45, gradient(-45, 0, 71, 0, ivory, purple.base, blue.ink))
  for (let i = 0; i < 6; i++)
    place(-34 + i * 19, -30, 1, () => {
      path('M-6 0V-15Q0 -28 6 -15V0Z', gold, deep, 2.7)
      line('M0 -17V0M-6 -10H6', deep, 1.2)
    })
  path(
    'M-47 -64A60 60 0 0 1 73 -64Z',
    gradient(-47, -94, 69, -91, blue.soft, blue.base, purple.ink),
    deep,
    3,
  )
  for (const d of [-1, 1])
    line('M13 -124Q' + (13 + d * 50) + ' -113 ' + (13 + d * 32) + ' -64', deep, 2.5)
  fill(-50, -67, 126, 8, deep)
  fill(-50, -67, 126, 3, gold)
  place(
    37,
    -94,
    1,
    () => {
      fill(-18, -12, 78, 25, deep)
      fill(-16, -9, 77, 18, gradient(0, -9, 0, 9, gold, ivory, gold, p.tones.warning.ink))
      fill(5, -11, 6, 22, deep)
      fill(52, -16, 12, 31, gold)
      oval(64, 0, 6, 15, blue.base, deep, 3)
      star(67, -8, 6)
    },
    -0.58,
  )
  for (let j = 0; j < 4; j++)
    fill(-25 - j * 3, -21 + j * 5, 76 + j * 6, 4, j % 2 ? purple.base : ivory)
}

function library(b: Brush) {
  const { path, line, place, fill, oval, deep, ivory, light, gold, p, gradient } = b
  const blue = p.tones.study
  for (let j = 0; j < 3; j++)
    place(
      -51,
      -22 - j * 14,
      1,
      () => {
        const ink = [p.tones.custom.ink, blue.ink, p.tones.exercise.ink][j]!
        path('M42 0H-32Q-48 -6 -32 -16H42Z', ink, deep, 2)
        fill(-29, -13, 70, 10, ivory)
        fill(-21, -10, 61, 1, p.borderStrong)
        fill(14, -12, 5, 14, gold)
      },
      j % 2 ? -0.12 : 0.05,
    )
  place(27, -23, 1, () => {
    path('M-53 0V-64L0 -89L50 -62V0Z', gradient(-53, 0, 55, 0, light, ivory, blue.base), deep, 3)
    for (let k = -2; k <= 2; k++) {
      fill(k * 20 - 6, -55, 12, 50, blue.ink)
      for (let i = 0; i < 3; i++) fill(k * 20 - 3, -51 + i * 16, 6, 11, i % 2 ? ivory : gold)
    }
    path('M-66 -57L-13 -99L22 -96L65 -57Z', blue.ink, deep, 3)
    fill(-20, -99, 40, 40, ivory)
    path('M-28 -99L0 -143L29 -99Z', blue.ink, deep, 3)
    path('M-25 -99L0 -143L-5 -99Z', blue.base)
    oval(0, -81, 16, 16, ivory, deep, 3)
    line('M0 -94V-81L7 -75', deep, 2.8)
    for (let i = 0; i < 3; i++) fill(-52 - i * 3, i * 4, 104 + i * 6, 4, i % 2 ? blue.ink : ivory)
    b.star(0, -144, 9, gold)
  })
  place(
    -79,
    -67,
    0.86,
    () => {
      path(
        'M0 0Q-23 -26 -51 -22V-62Q-18 -63 0 -45Q20 -65 48 -62V-21Q21 -25 0 0Z',
        ivory,
        blue.ink,
        4,
      )
      line(
        'M0 -46V-2M-43 -51L-10 -42M-43 -42L-10 -33M12 -43L41 -53M12 -35L41 -45',
        p.borderStrong,
        2,
      )
    },
    -0.29,
  )
}

function arena(b: Brush) {
  const { path, line, place, fill, oval, ivory, deep, gold, p, gradient } = b
  const red = p.tones.danger,
    grass = p.tones.exercise
  for (const d of [-1, 1])
    place(d * 79, -38, 1, () => {
      fill(-3, -67, 5, 72, deep)
      fill(-2, -67, 2, 70, ivory)
      fill(-19, -74, 38, 20, deep)
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 2; j++) oval(i * 11, -69 + j * 9, 3, 3, ivory)
    })
  path('M-107 -28Q0 -104 107 -28L92 -6Q0 27 -92 -6Z', ivory, deep, 4)
  oval(0, -23, 108, 31, red.base, ivory, 4)
  for (const k of [0, 1, 2]) oval(0, -23, 101 - k * 9, 28 - k * 4, 'transparent', ivory, 1.5)
  oval(0, -23, 74, 16, grass.base, grass.ink, 3)
  place(0, -48, 1, () => {
    for (const d of [-1, 1])
      line('M' + d * 34 + ' -72Q' + d * 83 + ' -85 ' + d * 52 + ' -44L' + d * 22 + ' -34', gold, 7)
    const shine = gradient(
      -42,
      0,
      44,
      0,
      p.tones.warning.base,
      ivory,
      gold,
      p.tones.warning.base,
      ivory,
    )
    path(
      'M-43 -84H43Q40 -31 8 -23L7 -11L31 -4V5H-32V-4L-8 -11V-23Q-40 -31 -43 -84Z',
      shine,
      p.tones.warning.ink,
      2,
    )
    fill(-47, -87, 94, 8, ivory)
    path(
      'M0 -74L6 -63L21 -61L11 -51L12 -39L0 -46L-13 -39L-11 -51L-21 -61L-7 -63Z',
      p.tones.warning.ink,
    )
  })
}

function kitchen(b: Brush) {
  const { path, line, fill, oval, place, ivory, p, gold, deep, light } = b
  const red = p.tones.danger
  for (let j = 0; j < 4; j++)
    oval(49 + j * 7, -118 - j * 11, 8 + j * 2, 8 + j * 1.2, mix(light, 'transparent', 57 - j * 10))
  fill(37, -124, 22, 53, deep)
  fill(34, -125, 28, 7, ivory)
  path('M-75 -10V-86L-53 -106H54L75 -86V-10Z', ivory, deep, 3)
  fill(-74, -91, 148, 20, red.ink)
  fill(-71, -16, 142, 9, red.ink)
  for (let i = -2; i < 3; i++) {
    fill(i * 28 - 11, -50, 22, 31, deep)
    fill(i * 28 - 9, -48, 18, 24, gold)
    line('M' + i * 28 + ' -49v26m-10 -13h20', deep, 2)
  }
  for (let j = 0; j < 9; j++)
    place((j - 4) * 19, -57, 1, () => {
      const dx = (4 - j) * 3
      path(
        'M-10 0L' + (dx - 8) + ' -32H' + (dx + 8) + 'L10 0Q0 16 -10 0Z',
        j % 2 ? light : red.base,
        red.ink,
        1.3,
      )
    })
  oval(0, -99, 31, 31, ivory, deep, 3)
  oval(0, -99, 25, 25, gold)
  path('M-20 -100Q0 -121 20 -100L16 -93L10 -97L2 -89L-6 -97L-15 -92Z', red.ink)
  place(-75, -24, 1, () => {
    oval(0, 0, 28, 9, deep)
    path('M-25 -18H23Q18 13 -16 1Z', ivory, deep, 2)
    line('M-10 -18L-25 -58M-4 -19L-12 -63', gold, 4)
    oval(0, -17, 23, 5, red.base)
  })
}

function castle(b: Brush) {
  const { place, line, fill, oval, path, ivory, gold, p, deep, star, gradient } = b
  const pink = p.tones.custom
  for (const i of [0, -1, 1]) {
    place(i * 59, -13, i ? 0.62 : 1, () => {
      fill(-31, -67, 62, 68, gradient(-31, 0, 31, 0, ivory, pink.soft, pink.base))
      fill(-1, -149, 3, 42, ivory)
      path('M1 -149Q19 -163 41 -144L25 -130L1 -134Z', gold, pink.ink, 2)
      path('M-42 -65L0 -132L42 -65Z', pink.ink, deep, 3)
      path('M-38 -65L0 -132L-6 -65Z', pink.base)
      fill(-38, -67, 76, 8, gold)
      path('M-17 0V-31Q0 -67 17 -31V0Z', deep)
      star(0, -25, 13, gold)
      oval(0, -87, 8, 8, ivory, gold, 3)
      line('M-29 -54V-5M28 -54V-5', ivory, 3)
    })
  }
  for (let j = 0; j < 4; j++)
    fill(-24 - j * 6, -11 + j * 5, 48 + j * 12, 4, j % 2 ? pink.base : ivory)
}

export function island(b: Brush, module: ModuleTone, seed: number) {
  const { place, fade, star, ivory, p } = b
  fade(0, -40, 186, 127, p.tones[module].base, 0.58)
  rock(b, seed)
  place(0, 3, 0.98, () =>
    ({ sleep: observatory, study: library, exercise: arena, diet: kitchen, custom: castle })[
      module
    ](b),
  )
  for (const [x, y, r] of [
    [-104, -95, 8],
    [103, -87, 6],
    [90, -125, 5],
    [-70, -138, 4],
  ] as const)
    star(x, y, r, ivory)
}
