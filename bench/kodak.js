import { join } from 'node:path'

// Keep every fourth photograph out of the profile.
export function kodak(directory) {
  const train = [], test = []
  for (let n = 1; n <= 24; n++) {
    const input = join(directory, 'kodim' + String(n).padStart(2, '0') + '.png')
    const split = n % 4 === 0 ? test : train
    split.push({ group: 'kodak', input })
  }
  return { train, test }
}
