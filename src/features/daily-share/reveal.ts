import { drawSparkle } from '@/features/checkin/share/poster/draw'
import { readPaletteFromDom } from '@/features/checkin/share/poster/palette'
import { at, course, mapLayout } from './layout'
import type { Volume, Style } from './pages'

// 与原图共用航线。预览层只绘制运动的光点和尾迹，不参与截图与长按分享。
export function revealRoute(image: HTMLImageElement, page: Volume, style: Style) {
  const frame = image.parentElement
  if (!frame || !image.clientWidth || !page.stops.length) return
  const map = mapLayout(
    page,
    image.naturalWidth > image.naturalHeight ? 'landscape' : 'portrait',
    style,
  )
  const curves = course(map)
  frame.querySelector('[data-reward]')?.remove()
  const overlay = document.createElement('canvas')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.dataset.reward = ''
  overlay.className = 'pointer-events-none absolute'
  overlay.width = map.w
  overlay.height = map.h
  Object.assign(overlay.style, {
    width: image.clientWidth + 'px',
    height: image.clientHeight + 'px',
    left: image.offsetLeft + 'px',
    top: image.offsetTop + 'px',
  })
  const c = overlay.getContext('2d')
  if (!c) return
  const p = readPaletteFromDom()
  frame.appendChild(overlay)
  const start = performance.now()
  function draw(now: number) {
    const t = (now - start - 125) / (1050 + curves.length * 135)
    if (
      !image.isConnected ||
      !overlay.isConnected ||
      !c ||
      t > 1.14 ||
      image.clientWidth !== overlay.clientWidth
    ) {
      overlay.remove()
      return
    }
    c.clearRect(0, 0, map.w, map.h)
    for (let j = 23; j >= 0; j--) {
      const f = (t - j * 0.004) * curves.length
      if (f < 0 || f >= curves.length) continue
      const { x, y } = at(curves[Math.floor(f)]!, f % 1)
      c.globalAlpha = 1 - j / 24
      drawSparkle(c, x, y, j === 0 ? 31 : 12 - j * 0.46, j % 3 ? p.tones.diet.base : p.surface)
    }
    map.anchors.forEach((a, i) => {
      const f = (t - (i + 1) / curves.length) * 6
      if (f < 0 || f > 1) return
      c.globalAlpha = 1 - f
      for (let j = 0; j < 12; j++) {
        const x = Math.cos(j * 2.4),
          y = Math.sin(j * 2.4)
        const dist = (90 + 94 * f) * a.scale
        drawSparkle(
          c,
          a.x + x * dist,
          a.y + y * dist,
          6 + (j % 5) * 3,
          j % 2 ? p.surface : p.tones.diet.base,
        )
      }
    })
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}
