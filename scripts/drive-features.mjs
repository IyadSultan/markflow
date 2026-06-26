// Verify: code-file syntax highlighting (.sql), code mode hides the markdown
// toolbar, and the zoom control changes the zoom level.
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const shotDir = process.env.SCREENSHOT_DIR || '/tmp/shots-feat'
mkdirSync(shotDir, { recursive: true })
const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const userDataDir = join(tmpdir(), `markflow-feat-${process.pid}`)
const log = (...a) => console.log(' ', ...a)
let failed = false
const check = (ok, msg) => { log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) failed = true }
const watchdog = setTimeout(() => { console.log('  WATCHDOG'); process.exit(3) }, 45_000)

let app
try {
  app = await electron.launch({
    executablePath: electronBin,
    args: [`--user-data-dir=${userDataDir}`, root, join(root, 'samples/query.sql')],
    timeout: 30_000
  })
  const page = await app.firstWindow()
  await page.waitForSelector('.preview-frame', { timeout: 15_000 })
  await page.waitForTimeout(900)

  // Code-file preview: highlighted SQL.
  const srcdoc = await page.evaluate(() => document.querySelector('.preview-frame')?.getAttribute('srcdoc') ?? '')
  check(srcdoc.includes('code-file'), 'preview rendered as a code file')
  check(srcdoc.includes('hljs-keyword'), 'SQL keywords are syntax-highlighted')
  check(srcdoc.includes('language-sql'), 'language tagged as sql')

  // Code mode hides the markdown formatting toolbar.
  const toolbarCount = await page.evaluate(() => document.querySelectorAll('.toolbar').length)
  check(toolbarCount === 0, 'markdown formatting toolbar is hidden for code files')

  // Title shows the file; status bar present.
  check(/query\.sql/.test(await page.evaluate(() => document.title)), 'window title shows query.sql')

  // Switch to split to see editor (CodeMirror) + preview together.
  await page.evaluate(() => [...document.querySelectorAll('.seg')].find((b) => b.textContent === 'Split')?.click())
  await page.waitForSelector('.cm-content', { timeout: 5000 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: join(shotDir, '01-sql-split.png') })

  // Zoom: read %, click +, verify it increases.
  const z0 = await page.evaluate(() => document.querySelector('.zoom-pct')?.textContent)
  await page.evaluate(() => document.querySelector('.zoom-group button:last-child')?.click())
  await page.evaluate(() => document.querySelector('.zoom-group button:last-child')?.click())
  await page.waitForTimeout(200)
  const z1 = await page.evaluate(() => document.querySelector('.zoom-pct')?.textContent)
  log(`zoom: ${z0} -> ${z1}`)
  check(z0 === '100%' && z1 === '120%', 'zoom + button increases zoom level')
  await page.screenshot({ path: join(shotDir, '02-zoomed.png') })

  // Reset zoom via the percentage button.
  await page.evaluate(() => document.querySelector('.zoom-pct')?.click())
  await page.waitForTimeout(150)
  const z2 = await page.evaluate(() => document.querySelector('.zoom-pct')?.textContent)
  check(z2 === '100%', 'clicking the % resets zoom')
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}
console.log('  ' + (failed ? 'FEAT: FAIL' : 'FEAT: PASS'))
process.exit(failed ? 1 : 0)
