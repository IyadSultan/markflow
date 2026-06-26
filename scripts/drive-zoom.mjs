// Verify zoom: + / − buttons, the Cmd/Ctrl++ keyboard shortcut, and two-finger
// trackpad pinch (dispatched as a ctrlKey wheel event).
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const userDataDir = join(tmpdir(), `markflow-zoom-${process.pid}`)
const log = (...a) => console.log(' ', ...a)
let failed = false
const check = (ok, msg) => { log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) failed = true }
const watchdog = setTimeout(() => { console.log('  WATCHDOG'); process.exit(3) }, 45_000)
const pct = (page) => page.evaluate(() => document.querySelector('.zoom-pct')?.textContent)

let app
try {
  app = await electron.launch({
    executablePath: electronBin,
    args: [`--user-data-dir=${userDataDir}`, root, join(root, 'samples/welcome.md')],
    timeout: 30_000
  })
  const page = await app.firstWindow()
  await page.waitForSelector('.zoom-pct', { timeout: 15_000 })
  await page.waitForTimeout(600)

  check((await pct(page)) === '100%', 'starts at 100%')

  // + button (last button in the zoom group)
  await page.evaluate(() => document.querySelector('.zoom-group button:last-child')?.click())
  await page.waitForTimeout(120)
  check((await pct(page)) === '110%', `+ button zooms in (now ${await pct(page)})`)

  // − button (first button)
  await page.evaluate(() => document.querySelector('.zoom-group button:first-child')?.click())
  await page.waitForTimeout(120)
  check((await pct(page)) === '100%', `− button zooms out (now ${await pct(page)})`)

  // Cmd/Ctrl + '+' keyboard (Shift-produced '+')
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '+', metaKey: true, bubbles: true, cancelable: true }))
  )
  await page.waitForTimeout(120)
  check((await pct(page)) === '110%', `Cmd/Ctrl++ keyboard zooms in (now ${await pct(page)})`)

  // Two-finger pinch out → ctrlKey wheel with negative deltaY → zoom in
  const before = await pct(page)
  await page.evaluate(() =>
    window.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, bubbles: true, cancelable: true }))
  )
  await page.waitForTimeout(120)
  const after = await pct(page)
  check(parseInt(after) > parseInt(before), `trackpad pinch-out zooms in (${before} -> ${after})`)

  // Pinch in → positive deltaY → zoom out
  await page.evaluate(() =>
    window.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: 120, bubbles: true, cancelable: true }))
  )
  await page.waitForTimeout(120)
  check(parseInt(await pct(page)) < parseInt(after), `trackpad pinch-in zooms out (now ${await pct(page)})`)
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}
console.log('  ' + (failed ? 'ZOOM: FAIL' : 'ZOOM: PASS'))
process.exit(failed ? 1 : 0)
