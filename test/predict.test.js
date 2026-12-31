import assert from 'node:assert/strict'
import test from 'node:test'
import { predict } from '../src/index.js'
import { features } from '../src/features.js'
import profile from '../src/profile.json' with { type: 'json' }
import { settings } from '../src/settings.js'
import { choose } from '../src/predict.js'

const image = { width: 64, height: 64, data: new Uint8Array(64 * 64 * 3) }

test('contrast ignores flat areas and stays finite on solid colors', () => {
  function stripes(step) {
    const data = image.data.map((_, i) => Math.floor(i / 3) % 2 * step)
    return features({ ...image, data })[3]
  }
  assert.equal(stripes(1), 0)
  assert.equal(stripes(128), 1)
  assert.ok(features(image).every(Number.isFinite))
})

test('defaults match the documented target and leave the input alone', () => {
  const copy = structuredClone(image)
  const first = predict(image)
  assert.deepEqual(first, predict(image, { target: 70 }))
  assert.deepEqual(image, copy)
  first.options.quality = -1
  assert.notEqual(predict(image).options.quality, -1)
})

test('format restrictions apply even when the target is out of reach', () => {
  const result = predict(image, { formats: ['jpeg'], target: 100 })
  assert.equal(result.format, 'jpeg')
  assert.ok(result.estimatedScore < 100)
  assert.deepEqual(predict(image, { formats: ['png'] }), {
    format: 'png', options: {}, estimatedScore: 100
  })
})

test('an exact target picks a lossless setting when available', () => {
  const result = predict(image, { target: 100 })
  assert.equal(result.estimatedScore, 100)
  assert.ok(result.format === 'png' || result.options.lossless)
})

test('rejects ambiguous pixel layouts and invalid settings', () => {
  assert.throws(() => predict({ ...image, width: 16 }), /RGB/)
  assert.throws(() => predict({ ...image, data: new Uint8Array(64 * 64 * 4) }), /RGB/)
  for (const target of [NaN, -1, 101, '80']) assert.throws(() => predict(image, { target }), /target/)
  for (const formats of [[], ['gif'], 'jpeg', [null]]) assert.throws(() => predict(image, { formats }), /formats/)
})

test('every row has a measurement for each setting', () => {
  for (const [features, ...results] of profile) {
    assert.equal(features.length, 5)
    assert.equal(results.length, settings.length)
    for (const [score, size] of results) {
      assert.ok(Number.isFinite(score) && score <= 100)
      assert.ok(size >= 0)
    }
  }
})

test('one weak neighbor is tolerated, two rule out a smaller file', () => {
  const profile = Array.from({ length: 5 }, (_, i) => [
    [i], [i < 2 ? 50 : 90, 10], [i < 1 ? 50 : 90, 20], [95, 30]
  ])
  const pick = target => choose(profile, [0], target, ['jpeg']).options.quality
  assert.equal(pick(50), 70)
  assert.equal(pick(80), 85)
  assert.equal(pick(92), 95)
})
