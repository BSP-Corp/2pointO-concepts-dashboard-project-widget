// Packages the built widget (app/ + plugin-manifest.json) into dist/*.zip for Zoho Creator → Settings → Widgets.
// Same flow as the Cost Analysis widget's `npm run pack`: delete .DS_Store, then `zet pack` (Zoho Extension Toolkit).
// Without zet on the machine, a zip with the identical layout is written instead.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { basename, join, relative } from 'node:path'

const fail = (msg) => {
  console.error(`✗ ${msg}`)
  process.exit(1)
}
if (!existsSync('app/widget.html')) fail('app/widget.html not found — the Vite build did not run')
if (!existsSync('plugin-manifest.json')) fail('plugin-manifest.json not found')

const removeDsStore = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (name === '.DS_Store') rmSync(p)
    else if (statSync(p).isDirectory()) removeDsStore(p)
  }
}
removeDsStore('app')
rmSync('dist', { recursive: true, force: true }) // only the latest package is kept

const zet = spawnSync('zet', ['pack'], { stdio: 'inherit' })
if (zet.error?.code === 'ENOENT') {
  console.warn('zet not found (npm install -g zoho-extension-toolkit) — writing the zip with the same layout instead')
  const name = basename(process.cwd()) // zet names the zip after the project folder
  execFileSync('mkdir', ['-p', 'dist'])
  execFileSync('zip', ['-qr', `dist/${name}.zip`, 'plugin-manifest.json', 'app'], { stdio: 'inherit' })
} else if (zet.status !== 0) {
  fail('zet pack failed')
}

const zips = existsSync('dist') ? readdirSync('dist').filter((f) => f.endsWith('.zip')) : []
if (!zips.length) fail('no zip was written to dist/')
if (zips.length !== 1) fail(`expected 1 zip in dist/, found ${zips.length}`)
const zip = join('dist', zips[0])

// Proper ZET package: plugin-manifest.json + every file of the fresh app/ build, byte for byte, nothing else.
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
const built = walk('app').map((f) => relative('.', f))
const packed = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !f.endsWith('/'))
const expected = ['plugin-manifest.json', ...built]
const missing = expected.filter((f) => !packed.includes(f))
if (missing.length) fail(`not in the package: ${missing.join(', ')}`)
const extra = packed.filter((f) => !expected.includes(f))
if (extra.length) fail(`unexpected files in the package: ${extra.join(', ')}`)
const changed = expected.filter((f) => !execFileSync('unzip', ['-p', zip, f]).equals(readFileSync(f)))
if (changed.length) fail(`package differs from the build: ${changed.join(', ')}`)

console.log(`✓ Widget package: ${zip}  (${(statSync(zip).size / 1024).toFixed(0)} KB, ${packed.length} files checked; upload in Creator → Settings → Widgets; index file /app/widget.html)`)
