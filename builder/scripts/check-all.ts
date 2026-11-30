// Compiles every preset, plus one design that uses every data field in the
// data bank (as text, and as a gauge where possible), for both FR570 sizes.
// Usage: npm run check   (needs the SDK + FR570 devices from the SDK Manager)

import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DATA_BANK } from '../src/dataBank'
import { generateView, requiredPermissions } from '../src/codegen'
import { makeElement, PRESETS, type Design, type El } from '../src/model'
import { BLOCKS, GALLERY } from '../src/gallery'
import { DATA_BY_ID } from '../src/dataBank'

const PROJECT = resolve(import.meta.dirname, '../..')
const sdk = readFileSync(join(homedir(), 'Library/Application Support/Garmin/ConnectIQ/current-sdk.cfg'), 'utf8').trim()
const PATH = `/opt/homebrew/opt/openjdk@21/bin:${sdk}/bin:${process.env.PATH}`
const key = join(PROJECT, 'developer_key.der')
if (!existsSync(key)) throw new Error('Missing developer_key.der in the project root')

const everything: Design = {
  name: 'Everything',
  background: '#000000',
  aodColor: '#808080',
  elements: [
    ...DATA_BANK.map((d, i) => ({ ...makeElement('text', 50 + (i % 6) * 55, 40 + Math.floor(i / 6) * 22, d.id), aod: i < 2, window: i % 3 === 0 ? { from: 1320, until: 300 } : null }) as El),
    ...DATA_BANK.filter((d) => d.progress).map((d) => makeElement('arc', 195, 195, d.id)),
    ...DATA_BANK.filter((d) => d.progress).map((d) => makeElement('bar', 195, 300, d.id)),
    ...(['circle', 'rect', 'line', 'hands', 'ticks'] as const).map((t) => ({ ...makeElement(t), aod: true })),
  ],
}

const allBlocks: Design = { name: 'All blocks', background: '#000000', aodColor: '#808080', elements: BLOCKS.flatMap((b) => b.build()) }
const designs = [...PRESETS.map((p) => p.build()), ...GALLERY.map((g) => g.build()), allBlocks, everything]
for (const d of designs)
  for (const el of d.elements)
    if ('dataId' in el && el.dataId && !DATA_BY_ID[el.dataId]) throw new Error(`${d.name}: unknown data field ${el.dataId}`)
const devices = process.argv.slice(2).length ? process.argv.slice(2) : ['fr57042mm', 'fr57047mm']
let failed = 0

for (const design of designs) {
  const dir = mkdtempSync(join(tmpdir(), 'runface-check-'))
  for (const f of ['monkey.jungle', 'resources', 'source/RunFaceApp.mc']) cpSync(join(PROJECT, f), join(dir, f), { recursive: true })
  const perms = requiredPermissions(design)
  const manifest = readFileSync(join(PROJECT, 'manifest.xml'), 'utf8')
    .replace(
      /<iq:permissions\s*\/>|<iq:permissions>[\s\S]*?<\/iq:permissions>/,
      `<iq:permissions>${perms.map((p) => `<iq:uses-permission id="${p}"/>`).join('')}</iq:permissions>`,
    )
    .replace(/<iq:products>[\s\S]*?<\/iq:products>/, `<iq:products>${devices.map((d) => `<iq:product id="${d}"/>`).join('')}</iq:products>`)
  writeFileSync(join(dir, 'manifest.xml'), manifest)
  writeFileSync(join(dir, 'source/RunFaceView.mc'), generateView(design))
  for (const device of devices) {
    try {
      const out = execFileSync('monkeyc', ['-d', device, '-f', join(dir, 'monkey.jungle'), '-o', join(dir, `${device}.prg`), '-y', key, '-w'], {
        env: { ...process.env, PATH },
        cwd: dir,
        encoding: 'utf8',
        stdio: 'pipe',
      })
      const warns = out.split('\n').filter((l) => l.includes('WARNING')).length
      console.log(`✅ ${design.name.padEnd(16)} ${device}  (${warns} warnings)`)
    } catch (e) {
      failed++
      const err = e as { stdout?: string; stderr?: string }
      console.log(`❌ ${design.name.padEnd(16)} ${device}  ${dir}\n${err.stdout ?? ''}${err.stderr ?? ''}`)
    }
  }
}
process.exit(failed ? 1 : 0)
