// Verify zoom paths that can be exercised headlessly: +/− buttons, the menu
// command path, and the ctrl+wheel pinch handler on the app window. (The numpad
// menu accelerators and pinch *over the preview iframe* are wired via Electron
// menu accelerators and the iframe bridge respectively and need a hardware check.)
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
const wheel = (page, deltaY) =>
  page.evaluate((dy) =>
    window.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: dy, bubbles: true, cancelable: true })),
  deltaY)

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

  await page.evaluate(() => document.querySelector('.zoom-group button:last-child')?.click())
  await page.waitForTimeout(120)
  check((await pct(page)) === '110%', `+ button zooms in (now ${await pct(page)})`)

  await page.evaluate(() => document.querySelector('.zoom-group button:first-child')?.click())
  await page.waitForTimeout(120)
  check((await pct(page)) === '100%', `− button zooms out (now ${await pct(page)})`)

  await app.evaluate(({ webContents }) =>
    webContents.getAllWebContents()[0].send('menu:command', { command: 'zoom-in' })
  )
  await page.waitForTimeout(120)
  check((await pct(page)) === '110%', `menu accelerator command path works (now ${await pct(page)})`)

  // ctrl+wheel pinch over the app window
  const before = await pct(page)
  await wheel(page, -40)
  await page.waitForTimeout(120)
  const afterIn = await pct(page)
  check(parseInt(afterIn) > parseInt(before), `pinch-out (ctrl+wheel) zooms in (${before} -> ${afterIn})`)

  await wheel(page, 120)
  await page.waitForTimeout(120)
  check(parseInt(await pct(page)) < parseInt(afterIn), `pinch-in (ctrl+wheel) zooms out (now ${await pct(page)})`)
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}
console.log('  ' + (failed ? 'ZOOM: FAIL' : 'ZOOM: PASS'))
process.exit(failed ? 1 : 0)
