import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

// The Connect IQ project lives one folder up from the builder.
const PROJECT = resolve(__dirname, '..')
const CIQ = join(homedir(), 'Library/Application Support/Garmin/ConnectIQ')
const JAVA_BIN = '/opt/homebrew/opt/openjdk@21/bin'
const KNOWN_DEVICES = new Set(['fr57042mm', 'fr57047mm'])
const KNOWN_PERMISSIONS = new Set(['UserProfile', 'SensorHistory', 'ComplicationSubscriber'])

function sdkBin(): string {
  const cfg = join(CIQ, 'current-sdk.cfg')
  if (!existsSync(cfg)) throw new Error('No Connect IQ SDK found. Install one with the SDK Manager.')
  return join(readFileSync(cfg, 'utf8').trim(), 'bin')
}

function env() {
  return { ...process.env, PATH: `${JAVA_BIN}:${sdkBin()}:${process.env.PATH}` }
}

function saveProject(view: string, permissions: string[], design: unknown) {
  const perms = permissions.filter((p) => KNOWN_PERMISSIONS.has(p))
  writeFileSync(join(PROJECT, 'source/RunFaceView.mc'), view)
  writeFileSync(join(PROJECT, 'design.json'), JSON.stringify(design, null, 2) + '\n')
  const manifestPath = join(PROJECT, 'manifest.xml')
  const block = perms.length
    ? `<iq:permissions>\n${perms.map((p) => `            <iq:uses-permission id="${p}"/>`).join('\n')}\n        </iq:permissions>`
    : '<iq:permissions/>'
  const manifest = readFileSync(manifestPath, 'utf8').replace(/<iq:permissions\s*\/>|<iq:permissions>[\s\S]*?<\/iq:permissions>/, block)
  writeFileSync(manifestPath, manifest)
  return `Saved source/RunFaceView.mc, design.json and manifest permissions (${perms.join(', ') || 'none'}).`
}

async function ensureKey(): Promise<string> {
  const der = join(PROJECT, 'developer_key.der')
  if (existsSync(der)) return der
  const pem = join(PROJECT, 'developer_key.pem')
  await run('openssl', ['genrsa', '-out', pem, '4096'])
  await run('openssl', ['pkcs8', '-topk8', '-inform', 'PEM', '-outform', 'DER', '-in', pem, '-out', der, '-nocrypt'])
  return der
}

async function build(device: string): Promise<string> {
  if (!KNOWN_DEVICES.has(device)) throw new Error(`Unknown device ${device}`)
  const key = await ensureKey()
  mkdirSync(join(PROJECT, 'bin'), { recursive: true })
  const out = join(PROJECT, 'bin/RunFace.prg')
  try {
    const { stdout, stderr } = await run('monkeyc', ['-d', device, '-f', join(PROJECT, 'monkey.jungle'), '-o', out, '-y', key, '-w'], {
      env: env(),
      cwd: PROJECT,
      maxBuffer: 10 * 1024 * 1024,
    })
    return `${stdout}${stderr}`.trim() + `\nBuilt bin/RunFace.prg for ${device}.`
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message: string }
    throw new Error(`${err.stdout ?? ''}${err.stderr ?? ''}`.trim() || err.message)
  }
}

async function simulatorRunning(): Promise<boolean> {
  try {
    await run('pgrep', ['-f', 'ConnectIQ.app'])
    return true
  } catch {
    return false
  }
}

async function launch(device: string): Promise<string> {
  const e = env()
  if (!(await simulatorRunning())) {
    spawn('connectiq', [], { env: e, detached: true, stdio: 'ignore' }).unref()
    await new Promise((r) => setTimeout(r, 4000))
  }
  const child = spawn('monkeydo', [join(PROJECT, 'bin/RunFace.prg'), device], { env: e, detached: true })
  let output = ''
  child.stdout.on('data', (d) => (output += d))
  child.stderr.on('data', (d) => (output += d))
  child.unref()
  await new Promise((r) => setTimeout(r, 3000))
  return `Launched in simulator (${device}).${output.trim() ? '\n' + output.trim() : ''}`
}

function connectIqApi(): Plugin {
  return {
    name: 'connect-iq-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'POST' || !req.url?.startsWith('/api/')) return next()
        let body = ''
        for await (const chunk of req) body += chunk
        const send = (ok: boolean, log: string) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok, log }))
        }
        try {
          const data = JSON.parse(body) as { view: string; permissions: string[]; design: unknown; device?: string; run?: boolean }
          const lines = [saveProject(data.view, data.permissions, data.design)]
          if (req.url === '/api/build') {
            lines.push(await build(data.device ?? 'fr57042mm'))
            if (data.run) lines.push(await launch(data.device ?? 'fr57042mm'))
          }
          send(true, lines.join('\n'))
        } catch (e) {
          send(false, e instanceof Error ? e.message : String(e))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), connectIqApi()],
  resolve: { alias: { '@': resolve(__dirname, './src') } },
})
