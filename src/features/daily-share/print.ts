// 16K 长边的整图需要约 506 MiB 的裸像素。分带重放 Canvas 指令，压缩流只持有当前带。
// PNG 使用标准 RGBA8 / Sub 过滤器。所有 IDAT 共享一个 zlib 流。
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  let n = i
  for (let j = 0; j < 8; j++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})
function chunk(name: string, bytes: Uint8Array) {
  const part = new Uint8Array(bytes.length + 12)
  const view = new DataView(part.buffer)
  view.setUint32(0, bytes.length)
  part.set(new TextEncoder().encode(name), 4)
  part.set(bytes, 8)
  let crc = 0xffffffff
  for (let i = 4; i < part.length - 4; i++) crc = table[(crc ^ part[i]!) & 255]! ^ (crc >>> 8)
  view.setUint32(part.length - 4, ~crc)
  return part
}
function sub(data: Uint8ClampedArray, width: number, height: number) {
  const stride = width * 4
  const pixels = new Uint8Array((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    const dest = y * (stride + 1)
    pixels[dest] = 1
    const start = y * stride
    pixels.set(data.subarray(start, start + 4), dest + 1)
    for (let i = 4; i < stride; i++) pixels[dest + i + 1] = data[start + i]! - data[start + i - 4]!
  }
  return pixels
}
export async function printPng(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  signal: AbortSignal,
) {
  const head = new Uint8Array(13)
  const view = new DataView(head.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  head[8] = 8
  head[9] = 6
  const parts: BlobPart[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head)]
  const canvas = document.createElement('canvas')
  canvas.width = width
  const band = Math.floor(6000000 / width),
    pad = 96
  canvas.height = band + pad * 2
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) throw Error('Canvas 不可用')
  const stream = new CompressionStream('deflate')
  const writer = stream.writable.getWriter()
  const compressed = stream.readable.pipeTo(
    new WritableStream({
      write(bytes) {
        parts.push(chunk('IDAT', bytes))
      },
    }),
  )
  try {
    for (let y = 0; y < height; y += band) {
      signal.throwIfAborted()
      const rows = Math.min(band, height - y)
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, width, canvas.height)
      c.translate(0, pad - y)
      c.scale(8, 8)
      c.imageSmoothingQuality = 'high'
      draw(c)
      const data = c.getImageData(0, pad, width, rows).data
      if (!data[3]) throw Error('画布尺寸超出限制')
      await writer.write(sub(data, width, rows))
      await new Promise((resolve) => window.setTimeout(resolve, 0))
    }
    await writer.close()
    await compressed
    signal.throwIfAborted()
    parts.push(chunk('IEND', new Uint8Array()))
    return new Blob(parts, { type: 'image/png' })
  } catch (error) {
    await Promise.allSettled([writer.abort(), compressed])
    throw error
  } finally {
    canvas.height = canvas.width = 0
  }
}
