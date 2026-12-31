import profile from './profile.json' with { type: 'json' }
import { features } from './features.js'
import { choose } from './predict.js'
import { settings } from './settings.js'

const supported = [...new Set(settings.map(setting => setting.format))]

/** Recommend one encoder setting for a packed 8-bit sRGB image. */
export function predict(image, { target = 70, formats = supported } = {}) {
  if (!Number.isFinite(target) || target < 0 || target > 100) {
    throw new RangeError('target must be a number from 0 to 100')
  }
  if (!Array.isArray(formats) || !formats.length || !Array.from(formats).every(f => supported.includes(f))) {
    throw new TypeError('Choose one or more formats from ' + supported.join(', '))
  }
  return choose(profile, features(image), target, formats)
}
