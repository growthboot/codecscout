// Optional external evaluation set. Pin the revisions so the test inputs
// never change under an existing result.
import sharp from 'sharp'
import { collect } from './measure.js'
import { report, inspect } from './report.js'

const vscode = 'https://media.githubusercontent.com/media/microsoft/vscode-docs/98fd20ed40dfda56a143a4f10fa7f244e70ad07a/docs'
const opencv = 'https://raw.githubusercontent.com/opencv/opencv/f222ae939b4662151d88efd43e9557586129d946/samples/data'
const development = {
  editor: {
    path: vscode + '/editing/images/codebasics',
    names: ['encodingselection', 'folding', 'global-search-replace', 'indentation-commands',
      'indentation-detection', 'search-editor-overview', 'search-replace-example', 'search']
  },
  opencv: {
    path: opencv,
    names: ['basketball1', 'box_in_scene', 'chessboard', 'graf1', 'imageTextN',
      'notes', 'rubberwhale1', 'smarties', 'sudoku', 'cards']
  },
  debugger: {
    path: vscode + '/debugtest/images/debugging',
    names: ['breakpoints', 'debug-callstack', 'debug-session', 'debugconsole',
      'launch-configuration', 'run', 'toolbar', 'variables']
  },
  graphics: {
    path: opencv,
    names: ['chicky_512', 'digits', 'gradient', 'opencv-logo', 'pic1']
  },
  photos: {
    path: opencv,
    extension: 'jpg',
    names: ['baboon', 'building', 'butterfly', 'fruits', 'home']
  }
}

const holdout = {
  terminal: {
    path: vscode + '/terminal/images/basics',
    names: ['integrated-terminal', 'link-file', 'open-in-terminal-command', 'select-profile-dropdown',
      'shell-integration', 'tabs', 'terminal-editor-grid', 'terminal-find']
  },
  samples: {
    path: opencv,
    extension: 'jpg',
    names: ['Blender_Suzanne1', 'HappyFish', 'aloeL', 'apple', 'board',
      'gauge-1', 'leuvenA', 'starry_night', 'stuff', 'text_defocus']
  }
}

const evaluate = process.argv.includes('--holdout')
const sets = evaluate ? holdout : development
console.log('Fetching public test images from GitHub. Ctrl+C stops. Rerun to reuse scores.')
const inputs = []
for (const [group, { path, names, extension = 'png' }] of Object.entries(sets)) {
  for (const name of names) {
    console.log(group, name)
    const url = path + '/' + name + '.' + extension
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(url + ' returned ' + response.status)
    const input = await sharp(Buffer.from(await response.arrayBuffer()))
      .flatten({ background: 'white' })
      .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
      .png().toBuffer()
    inputs.push({ group, input })
  }
}
await report(await collect(inputs, inspect), evaluate ? '.local/holdout.json' : '.local/public.json')
