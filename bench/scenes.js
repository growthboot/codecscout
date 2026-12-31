import sharp from 'sharp'

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const colors = ['#225674', '#fc9e52', '#f75265', '#7ad5b4', '#5442a4']

function paragraph(size, color) {
  return repeat(16, i =>
    `<text x="16" y="${24 + i * (size + 6)}" font-family="sans-serif" font-size="${size}" fill="${color}">
       ${i + 1}. Northbound express  08:35  Platform 4  /  0123456789
     </text>`)
}

function shapes(step) {
  return repeat(500, i =>
    `<rect x="${i * step % 512}" y="${Math.floor(i * step / 512) * step}"
       width="${step - 4}" height="${step - 4}" fill="${colors[i % colors.length]}" />`)
}

function plot(seed) {
  return repeat(9, j => {
    const points = repeat(130, i => `${4 * i},${160 + 130 * Math.sin(i * (seed + j + 1) / 80)} `)
    return `<polyline fill="none" stroke="${colors[j % colors.length]}" points="${points}"/>`
  })
}

const gradient = `<defs><linearGradient id="sky" x2="1" y2="1">
  <stop stop-color="#182651"/><stop offset="1" stop-color="#54aabc"/>
</linearGradient></defs>`

async function render(background, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="320">
    ${gradient}<rect width="512" height="320" fill="${background}"/>${body}</svg>`
  return sharp(Buffer.from(svg)).removeAlpha().png().toBuffer()
}

export async function scenes() {
  const train = [], test = []
  for (let i = 0; i < 6; i++) {
    const size = 10 + i * 2
    train.push(
      { group: 'paper', input: await render('#fff', paragraph(size, '#18202b')) },
      { group: 'dark', input: await render('#152233', paragraph(size, '#fff')) },
      { group: 'color', input: await render(colors[i % 5], paragraph(size, '#fffdc9')) },
      { group: 'gradient', input: await render('url(#sky)', paragraph(size, '#fff')) },
      { group: 'shapes', input: await render('#fff', shapes(16 + 8 * i)) },
      { group: 'plot', input: await render('#fff', plot(i)) }
    )

    // Reserve both of these layouts for evaluation.
    const grid = repeat(60, j =>
      `<circle cx="${23 + (j % 10) * 51}" cy="${25 + Math.floor(j / 10) * 52}"
        r="${6 + i * 3}" fill="${colors[j % 5]}" />`)
    const cards = repeat(8, j =>
      `<g transform="translate(${12 + j % 2 * 250} ${8 + Math.floor(j / 2) * 78})">
        <rect width="236" height="68" rx="6" fill="white"/>
        <rect width="${40 + j * 26}" height="6" fill="${colors[j % 5]}"/>
        <text x="12" y="39" font-size="${size}" font-family="monospace">Line ${j} / ${j * 12} km</text>
      </g>`)
    test.push(
      { group: 'circles', input: await render('#f2f5fc', grid) },
      { group: 'cards', input: await render('url(#sky)', cards) }
    )
  }
  return { train, test }
}
