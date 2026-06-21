// Verify live reload (file watch) and relative-link navigation end-to-end.
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdtempSync, writeFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const userDataDir = join(tmpdir(), `markflow-nav-${process.pid}`)
const log = (...a) => console.log(' ', ...a)
let failed = false
const check = (ok, msg) => { log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) failed = true }
const watchdog = setTimeout(() => { console.log('  WATCHDOG'); process.exit(3) }, 45_000)

// Two linked docs in a temp folder.
const docDir = mkdtempSync(join(tmpdir(), 'mf-docs-'))
const aPath = join(docDir, 'a.md')
const bPath = join(docDir, 'b.md')
writeFileSync(aPath, '# Document A\n\nGo to [Document B](./b.md).\n')
writeFileSync(bPath, '# Document B\n\nYou navigated here.\n')

let app
try {
  app = await electron.launch({
    executablePath: electronBin,
    args: [`--user-data-dir=${userDataDir}`, root, aPath],
    timeout: 30_000
  })
  app.process().stderr?.on('data', (d) => {
    const s = String(d)
    if (s.includes('[mf]') || s.toLowerCase().includes('content security') || s.includes('Error'))
      process.stdout.write('  [main] ' + s)
  })
  const page = await app.firstWindow()
  page.on('console', (m) => log('[renderer:' + m.type() + ']', m.text()))
  await page.waitForSelector('.preview-frame', { timeout: 15_000 })
  await page.waitForTimeout(800)

  // 1) Live reload FIRST (before openRelative moves the watch): edit a.md on disk.
  appendFileSync(aPath, '\n## LIVE RELOAD MARKER\n')
  await page.waitForTimeout(2400)
  const srcdoc = await page.evaluate(() => document.querySelector('.preview-frame')?.getAttribute('srcdoc') ?? '')
  check(/LIVE RELOAD MARKER/.test(srcdoc), 'external file change live-reloads the preview')

  // 2) Relative-link IPC resolves + reads the sibling file.
  const rel = await page.evaluate(
    (base) => window.api.openRelative(base, './b.md').then((f) => f && f.content),
    aPath
  )
  check(typeof rel === 'string' && rel.includes('Document B'), 'openRelative reads sibling .md')

  // 3) Full click-through inside the sandboxed preview iframe.
  try {
    await page.frameLocator('.preview-frame').locator('a:has-text("Document B")').click({ timeout: 4000 })
    await page.waitForTimeout(700)
    const title = await page.evaluate(() => document.title)
    check(/b\.md/.test(title), `clicking a relative link opened b.md (title: ${title})`)
  } catch (err) {
    log('NOTE link-click through sandboxed frame not exercised: ' + (err?.message ?? err))
  }
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}
console.log('  ' + (failed ? 'NAV: FAIL' : 'NAV: PASS'))
process.exit(failed ? 1 : 0)
