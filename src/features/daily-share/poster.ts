import { hashSeed } from '@/features/checkin/share/poster/draw'
import { loadImage, posterLogo } from '@/features/checkin/share/report-poster'
import type { PosterOrientation } from '@/components/ui/report-share-sheet'
import { brush } from './brush'
import { heading, signature, trim } from './frame'
import { journal } from './journal'
import { mapLayout } from './layout'
import { mapRoute } from './route'
import type { VisibleDay } from './model'
import type { Style, Volume } from './pages'
import { backdrop, type Theme } from './scenery'
import type { Draft } from './schemas'

type Input = {
  day: VisibleDay
  draft: Draft | null
  orientation: PosterOrientation
  svgDataUrl: string | null
  volumes: Volume[]
  index: number
  theme: Theme
  style: Style
  ultra: boolean
}

export function paintMap(
  ctx: CanvasRenderingContext2D,
  input: Input,
  pet: HTMLImageElement | null,
  logo: HTMLImageElement | null,
) {
  const { day, draft, index, volumes, theme, style, orientation } = input
  const volume = volumes[index]!
  const layout = mapLayout(volume, orientation, style)
  const b = brush(ctx, layout, theme, undefined, logo)
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const folio = volume.overview
    ? '全日精选'
    : volumes.length > 1
      ? '明细 ' + index + ' / ' + (volumes.length - 1)
      : ''
  if (style === 'journal') {
    journal(b, volume, day, draft, pet, folio)
    ctx.restore()
    return
  }
  backdrop(b, hashSeed(day.date))
  heading(b, day, draft, folio)
  mapRoute(b, volume, style, pet)
  signature(b, day, draft, pet)
  b.place(26, 26, 1, () => trim(b, b.w - 52, b.h - 52, 1))
  ctx.restore()
}

export async function printDailyPoster(input: Input, signal: AbortSignal) {
  const { printPng } = await import('./print')
  const [pet, logo] = await Promise.all([
    input.svgDataUrl ? loadImage(input.svgDataUrl) : null,
    loadImage(posterLogo()),
    document.fonts.ready,
  ])
  const wide = input.orientation === 'landscape'
  return printPng(
    wide ? 15360 : 8640,
    wide ? 8640 : 15360,
    (c) => paintMap(c, input, pet, logo),
    signal,
  )
}

export async function renderDailyPoster(input: Input) {
  const wide = input.orientation === 'landscape'
  const scale = input.ultra ? 4 : 2
  const [pet, logo] = await Promise.all([
    input.svgDataUrl ? loadImage(input.svgDataUrl) : null,
    loadImage(posterLogo()),
    document.fonts.ready,
  ])
  const canvas = document.createElement('canvas')
  const width = (canvas.width = (wide ? 1920 : 1080) * scale)
  const height = (canvas.height = (wide ? 1080 : 1920) * scale)
  try {
    const c = canvas.getContext('2d')
    if (!c) throw Error('Canvas 不可用')
    c.scale(scale, scale)
    c.imageSmoothingQuality = 'high'
    paintMap(c, input, pet, logo)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(Error('导出失败'))), 'image/png'),
    )
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = reject
      r.readAsDataURL(blob)
    })
    return { width, height, blob, dataUrl }
  } finally {
    canvas.width = canvas.height = 0
  }
}
