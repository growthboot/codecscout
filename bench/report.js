import { writeFile } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import { predict } from '../src/index.js'
import { settings } from '../src/settings.js'

const targets = [70, 80, 90]

function settingIndex({ format, options }) {
  const index = settings.findIndex(s => s.format === format && isDeepStrictEqual(s.options, options))
  if (index < 0) throw new Error('Missing benchmark setting for ' + format)
  return index
}

export function inspect(image) {
  const picks = {}
  for (const target of targets) picks[target] = settingIndex(predict(image, { target }))
  const start = performance.now()
  for (let i = 0; i < 50; i++) predict(image)
  return { picks, predictionMs: (performance.now() - start) / 50 }
}

export function summarize(rows, target, pick) {
  let passed = 0, format = 0, exact = 0, overhead = 0
  let bytes = 0, bestBytes = 0, encodeMs = 0
  for (const row of rows) {
    const choice = pick(row)
    const actual = row.results[choice]
    const eligible = row.results.filter(r => r.score >= target)
    const best = eligible.reduce((a, b) => a.bytes <= b.bytes ? a : b)
    const winner = row.results.indexOf(best)
    bytes += actual.bytes
    bestBytes += best.bytes
    encodeMs += actual.ms
    if (settings[choice].format === settings[winner].format) format++
    if (actual.score < target) continue
    passed++
    if (actual.bytes === best.bytes) exact++
    overhead += actual.bytes / best.bytes - 1
  }
  return {
    target, images: rows.length, passed, format, exact, bytes, bestBytes,
    extraPercent: passed ? +(100 * overhead / passed).toFixed(1) : null,
    encodeMs: +(encodeMs / rows.length).toFixed(1)
  }
}

export async function report(rows, file) {
  const webp = settingIndex({ format: 'webp', options: { quality: 80 } })
  const avif = settingIndex({ format: 'avif', options: { quality: 60, effort: 3 } })
  const summary = []
  for (const target of targets) {
    summary.push({ method: 'predict', ...summarize(rows, target, row => row.picks[target]) })
    summary.push({ method: 'AVIF 60', ...summarize(rows, target, () => avif) })
    summary.push({ method: 'WebP 80', ...summarize(rows, target, () => webp) })
  }
  console.table(summary)
  console.log('Fixed settings at target 70')
  console.table(settings.map(({ format, options }, i) => ({
    codec: format, quality: options.quality ?? 'lossless',
    ...summarize(rows, 70, () => i)
  })))
  const times = rows.map(r => r.predictionMs).sort((a, b) => a - b)
  const percentile = p => (1000 * times[Math.ceil(times.length * p) - 1]).toFixed(1)
  console.log('Prediction in microseconds. Median', percentile(.5), 'p95', percentile(.95))
  const groups = Object.groupBy(rows, row => row.group)
  console.table(Object.entries(groups).map(([group, items]) =>
    ({ group, ...summarize(items, 70, row => row.picks[70]) })))
  await writeFile(file, JSON.stringify({ settings, rows }, null, 2))
  console.log('Per-image scores written to', file)
}
