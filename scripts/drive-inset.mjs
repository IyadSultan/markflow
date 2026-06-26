// Verify the top-bar left inset stays constant in *screen* pixels across zoom
// levels (so the brand never overlaps the native macOS traffic lights). CSS px
// for the inset should scale as 72/zoom; on screen (after webFrame zoom) that is
// a constant ~72px.
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const shotDir = process.env.SCREENSHOT_DIR || '/tmp/shots-inset'
mkdirSync(shotDir, { recursive: true })
const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const userDataDir = join(tmpdir(), `markflow-inset-${process.pid}`)
const log = (...a) => console.log(' ', ...a)
let failed = false
const check = (ok, msg) => { log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) failed = true }
const watchdog = setTimeout(() => { console.log('  WATCHDOG'); process.exit(3) }, 45_000)

const brandLeft = (page) =>
  page.evaluate(() => Math.round(document.querySelector('.top-bar__brand').getBoundingClientRect().left))
const setZoom = (page, z) =>
  page.evaluate((zz) => { /* drive the store directly for a deterministic level */
    const el = document.querySelector('.zoom-pct')
    void el; window.__mfSetZoom && window.__mfSetZoom(zz)
  }, z)

let app
try {
  app = await electron.launch({
    executablePath: electronBin,
    args: [`--user-data-dir=${userDataDir}`, root, join(root, 'samples/welcome.md')],
    timeout: 30_000
  })
  const page = await app.firstWindow()
  await page.waitForSelector('.top-bar__brand', { timeout: 15_000 })
  await page.waitForTimeout(500)

  // 100%
  const at100 = await brandLeft(page)
  await page.screenshot({ path: join(shotDir, '01-zoom100.png'), clip: { x: 0, y: 0, width: 360, height: 60 } })
  log('brand CSS-left @100% =', at100)

  // Zoom out to 50% using the − button five times.
  for (let i = 0; i < 5; i++) await page.evaluate(() => document.querySelector('.zoom-group button:first-child')?.click())
  await page.waitForTimeout(200)
  const pct = await page.evaluate(() => document.querySelector('.zoom-pct')?.textContent)
  const at50 = await brandLeft(page)
  await page.screenshot({ path: join(shotDir, '02-zoom50.png'), clip: { x: 0, y: 0, width: 360, height: 60 } })
  log(`brand CSS-left @${pct} =`, at50)

  // CSS-left should grow ~1/zoom (≈2x at 50%), which keeps screen px constant.
  check(at50 >= at100 * 1.7, `inset counter-scales with zoom-out (${at100} -> ${at50} CSS px @ ${pct})`)
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}
console.log('  ' + (failed ? 'INSET: FAIL' : 'INSET: PASS'))
process.exit(failed ? 1 : 0)
