// Sample adjacent RGB pixels at scattered positions. A regular grid can
// line up with the pattern in a diagram and miss almost every edge.
export function features({ data, width, height }) {
  if (!(data instanceof Uint8Array) || !Number.isSafeInteger(width) ||
      !Number.isSafeInteger(height) || width < 2 || height < 2 ||
      width * height * 3 !== data.length) {
    throw new TypeError('Expected packed 8-bit RGB pixels, at least 2 by 2')
  }

  const palette = new Uint8Array(4096)
  const count = Math.min(4096, width * height)
  let seed = 17
  let flat = 0, rough = 0, edges = 0, colors = 0

  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const pixel = Math.floor(seed / 2 ** 32 * (width * height - width))
    const p = pixel * 3
    const q = p + (i % 2 || pixel % width === width - 1 ? width * 3 : 3)
    const r = data[p], g = data[p + 1], b = data[p + 2]
    const delta = Math.max(Math.abs(r - data[q]), Math.abs(g - data[q + 1]), Math.abs(b - data[q + 2]))
    if (delta === 0) flat++
    if (delta > 8) rough++
    if (delta > 48) edges++

    const bin = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4)
    if (!palette[bin]) {
      palette[bin] = 1
      colors++
    }
  }

  // Ignore flat backgrounds when comparing sharp transitions with gradual ones.
  const contrast = flat === count ? 1 : rough / (count - flat)
  return [flat / count, rough / count, edges / count, contrast, Math.log2(colors) / 12]
}
