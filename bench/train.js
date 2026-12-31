import { writeFile } from 'node:fs/promises'
import { scenes } from './scenes.js'
import { collect } from './measure.js'
import { kodak } from './kodak.js'
import { train } from './profile.js'

const directory = process.argv[2]
if (!directory) throw new Error('Usage: npm run train -- path/to/kodak')
console.log('Calibrating on drawings, text and photos. Ctrl+C stops. Rerun to reuse finished scores.')
const photos = kodak(directory).train
const inputs = [...(await scenes()).train, ...photos]
const rows = await collect(inputs)
const profile = train(rows).map(row => JSON.stringify(row))
await writeFile('src/profile.json', '[\n' + profile.join(',\n') + '\n]\n')
console.log('Wrote src/profile.json from', rows.length, 'images')
