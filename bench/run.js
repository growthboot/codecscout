import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { collect } from './measure.js'
import { inspect, report } from './report.js'
import { kodak } from './kodak.js'
import { scenes } from './scenes.js'

const { values } = parseArgs({ options: {
  kodak: { type: 'string' },
  input: { type: 'string' }
} })

console.log('Measuring 11 settings per image. Ctrl+C stops. Rerun to reuse finished scores.')
const inputs = (await scenes()).test
if (values.kodak) inputs.push(...kodak(values.kodak).test)
if (values.input) {
  const names = (await readdir(values.input)).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort()
  if (!names.length) throw new Error('No PNG, JPEG or WebP images in input directory')
  for (const name of names) inputs.push({ group: 'input', input: join(values.input, name) })
}

const rows = await collect(inputs, inspect)
await report(rows, '.local/results.json')
