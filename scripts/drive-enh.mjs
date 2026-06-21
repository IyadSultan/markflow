// Verify the enhancement features: Mermaid SVG, KaTeX, TOC sidebar, status bar,
// frontmatter stripping. Opens samples/showcase.md.
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const shotDir = process.env.SCREENSHOT_DIR || '/tmp/shots-enh'
mkdirSync(shotDir, { recursive: true })
const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const userDataDir = join(tmpdir(), `markflow-enh-${process.pid}`)
const log = (...a) => console.log(' ', ...a)
let failed = false
const check = (ok, msg) => { log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) failed = true }
const watchdog = setTimeout(() => { console.log('  WATCHDOG'); process.exit(3) }, 45_000)

let app
try {
  app = await electron.launch({
    executablePath: electronBin,
    args: [`--user-data-dir=${userDataDir}`, root, join(root, 'samples/showcase.md')],
    timeout: 30_000
  })
  const page = await app.firstWindow()
  await page.waitForSelector('.preview-frame', { timeout: 15_000 })
  // Mermaid renders asynchronously; give it time.
  await page.waitForTimeout(2500)

  const srcdoc = await page.evaluate(() => document.querySelector('.preview-frame')?.getAttribute('srcdoc') ?? '')
  check(srcdoc.includes('class="katex"'), 'KaTeX math rendered in preview')
  check(srcdoc.includes('<svg'), 'Mermaid diagram rendered to SVG')
  check(!srcdoc.includes('title: MarkFlow Showcase'), 'YAML frontmatter stripped from preview')
  check(srcdoc.includes('data:font/woff2'), 'KaTeX fonts inlined (offline)')

  // Status bar.
  const status = await page.evaluate(() => document.querySelector('.status-bar')?.textContent ?? '')
  log('status bar:', JSON.stringify(status))
  check(/\d+ words/.test(status) && /min read/.test(status), 'status bar shows word count + reading time')

  // Toggle the TOC via the menu command path (sent from main).
  await app.evaluate(({ webContents }) =>
    webContents.getAllWebContents()[0].send('menu:command', { command: 'toggle-toc' })
  )
  await page.waitForTimeout(400)
  const tocItems = await page.evaluate(() => document.querySelectorAll('.toc__item').length)
  check(tocItems >= 4, `TOC sidebar lists headings (${tocItems} entries)`)
  await page.screenshot({ path: join(shotDir, '01-showcase.png') })

  // Click a TOC entry (should not throw).
  await page.evaluate(() => document.querySelectorAll('.toc__item')[3]?.click())
  await page.waitForTimeout(300)
  await page.screenshot({ path: join(shotDir, '02-toc-click.png') })
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}
console.log('  ' + (failed ? 'ENH: FAIL' : 'ENH: PASS'))
process.exit(failed ? 1 : 0)
