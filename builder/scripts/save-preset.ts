// Writes a preset into the Connect IQ project (same as "Save to project").
// Usage: npx tsx scripts/save-preset.ts runface
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { generateView, requiredPermissions } from '../src/codegen'
import { PRESETS } from '../src/model'

const PROJECT = resolve(import.meta.dirname, '../..')
const preset = PRESETS.find((p) => p.id === (process.argv[2] ?? 'runface'))
if (!preset) throw new Error(`Unknown preset. Options: ${PRESETS.map((p) => p.id).join(', ')}`)
const design = preset.build()
const perms = requiredPermissions(design)
writeFileSync(join(PROJECT, 'source/RunFaceView.mc'), generateView(design))
writeFileSync(join(PROJECT, 'design.json'), JSON.stringify(design, null, 2) + '\n')
const block = perms.length
  ? `<iq:permissions>\n${perms.map((p) => `            <iq:uses-permission id="${p}"/>`).join('\n')}\n        </iq:permissions>`
  : '<iq:permissions/>'
const m = join(PROJECT, 'manifest.xml')
writeFileSync(m, readFileSync(m, 'utf8').replace(/<iq:permissions\s*\/>|<iq:permissions>[\s\S]*?<\/iq:permissions>/, block))
console.log(`Saved "${preset.name}" (permissions: ${perms.join(', ') || 'none'})`)
