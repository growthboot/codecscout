import assert from 'node:assert/strict'
import test from 'node:test'
import { summarize } from '../bench/report.js'
import { kodak } from '../bench/kodak.js'

test('a smaller file below the target earns no savings credit', () => {
  const row = { results: [
    { bytes: 50, score: 69, ms: 1 },
    { bytes: 100, score: 70, ms: 2 },
    { bytes: 110, score: 90, ms: 3 }
  ] }
  const summary = summarize([row], 70, () => 0)
  assert.equal(summary.passed, 0)
  assert.equal(summary.exact, 0)
  assert.equal(summary.extraPercent, null)
  assert.equal(summary.bestBytes, 100)
  assert.equal(summarize([row], 70, () => 1).exact, 1)
  assert.equal(summarize([row], 70, () => 2).extraPercent, 10)
})

test('photos used to calibrate the model never enter the photo benchmark', () => {
  const { train, test } = kodak('photos')
  assert.equal(train.length, 18)
  assert.equal(test.length, 6)
  assert.equal(new Set([...train, ...test].map(row => row.input)).size, 24)
})
