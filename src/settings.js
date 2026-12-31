// Each entry can go straight to sharp[format](options).
const levels = (format, qualities, options = {}) =>
  qualities.map(quality => ({ format, options: { quality, ...options } }))

export const settings = [
  ...levels('jpeg', [70, 85, 95]),
  ...levels('webp', [65, 80, 92]),
  ...levels('avif', [45, 60, 75], { effort: 3 }),
  { format: 'webp', options: { lossless: true } },
  { format: 'png', options: {} }
]
