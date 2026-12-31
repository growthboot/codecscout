import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { features } from '../src/features.js'
import { settings } from '../src/settings.js'

const cache = '.local/scores'
const version = JSON.stringify([1, sharp.versions, settings])

async function pixels(input) {
  const { data, info } = await sharp(input).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  if (info.channels !== 3) throw new Error('Only opaque RGB inputs are supported. Remove alpha first.')
  return { data, width: info.width, height: info.height }
}

async function measure(image, dir) {
  const { width, height, data } = image
  const original = () => sharp(data, { raw: { width, height, channels: 3 } })
  const reference = dir + '/original.png'
  const decoded = dir + '/decoded.png'
  await original().png({ compressionLevel: 1 }).toFile(reference)

  const results = []
  for (const { format, options } of settings) {
    const encoder = original()[format](options)
    const start = performance.now()
    const encoded = await encoder.toBuffer()
    const ms = performance.now() - start
    let score = 100
    if (format === 'png' || options.lossless) {
      if (!(await pixels(encoded)).data.equals(data)) throw new Error('Lossless round trip failed')
    } else {
      await sharp(encoded).png({ compressionLevel: 1 }).toFile(decoded)
      const output = execFileSync('ssimulacra2', [reference, decoded], { encoding: 'utf8', timeout: 15000 })
      score = Number.parseFloat(output)
      if (!Number.isFinite(score)) throw new Error('Invalid SSIMULACRA2 score: ' + output)
    }
    results.push({ score, bytes: encoded.length, ms })
  }
  return results
}

export async function collect(inputs, inspect) {
  await mkdir(cache, { recursive: true })
  const dir = await mkdtemp('.local/measure-')
  const rows = []
  let progress = 0
  try {
    for (const { group, input } of inputs) {
      const image = await pixels(input)
      const { width, height, data } = image
      const id = createHash('sha256').update(width + 'x' + height).update(data).digest('hex')
      const key = createHash('sha256').update(id + version).digest('hex')
      const file = cache + '/' + key + '.json'
      console.log(group, ++progress + '/' + inputs.length, width + 'x' + height)
      const cached = await readFile(file, 'utf8').catch(error => {
        if (error.code !== 'ENOENT') throw error
      })
      const results = cached ? JSON.parse(cached) : await measure(image, dir)
      if (!cached) await writeFile(file, JSON.stringify(results))
      rows.push({ id, group, size: width * height, features: features(image), results, ...inspect?.(image) })
    }
    return rows
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
