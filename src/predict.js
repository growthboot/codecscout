import { settings } from './settings.js'

function distance(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2
  return sum
}

// Five neighbors vote on the size and quality of each encoder setting.
// Require four to meet the target. A single unusually bad match gets a pass.
export function choose(profile, features, target, formats) {
  const neighbors = profile
    .map(row => ({ row, distance: distance(row[0], features) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5)

  let smallest
  let closest
  for (const [index, { format, options }] of settings.entries()) {
    if (!formats.includes(format)) continue
    const samples = neighbors.map(({ row }) => row[index + 1])
    const scores = samples.map(([score]) => score).sort((a, b) => a - b)
    const estimatedScore = scores[1]
    const size = samples.reduce((total, [, bytes]) => total + bytes, 0)
    const candidate = { format, options, estimatedScore, size }
    if (!closest || estimatedScore > closest.estimatedScore) closest = candidate
    if (estimatedScore >= target && (!smallest || size < smallest.size)) smallest = candidate
  }
  const { format, options, estimatedScore } = smallest ?? closest
  return { format, options: { ...options }, estimatedScore }
}
