// Phase 2 interaction check: type in CodeMirror → debounced preview updates;
// drag the split divider → editor pane resizes; toggle to WYSIWYG.
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'

// Isolated profile so the app's single-instance lock never collides with
// another instance (which would make this launch quit instantly and hang).
const userDataDir = join(tmpdir(), `markflow-drive-${process.pid}`)
// Edit a throwaway copy so the close-guard auto-save never touches the repo sample.
const sampleCopy = join(tmpdir(), `markflow-sample-${process.pid}.md`)

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const shotDir = process.env.SCREENSHOT_DIR || '/tmp/shots-p2'
mkdirSync(shotDir, { recursive: true })
const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const log = (...a) => { console.log(' ', ...a) }
let failed = false
const check = (ok, msg) => { log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) failed = true }
const step = (s) => log('· ' + s)

const watchdog = setTimeout(() => { console.log('  WATCHDOG TIMEOUT'); process.exit(3) }, 45_000)

let app
try {
  step('launching')
  copyFileSync(join(root, 'samples/welcome.md'), sampleCopy)
  app = await electron.launch({ executablePath: electronBin, args: [`--user-data-dir=${userDataDir}`, root, sampleCopy], timeout: 30_000 })
  const page = await app.firstWindow()
  await page.waitForSelector('.preview-frame', { timeout: 15_000 })
  await page.waitForTimeout(1000)
  step('launched')

  step('switching to split')
  await page.evaluate(() => [...document.querySelectorAll('.seg')].find((b) => b.textContent === 'Split')?.click())
  await page.waitForSelector('.cm-content', { timeout: 5_000 })
  await page.waitForTimeout(400)
  step('split ready')

  step('typing into editor')
  await page.click('.cm-content', { timeout: 5_000 })
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.type('# DRIVER EDIT\n\n', { delay: 8 })
  step('typed')

  await page.waitForTimeout(600)
  const srcdoc = await page.evaluate(() => document.querySelector('.preview-frame')?.getAttribute('srcdoc') ?? '')
  check(/DRIVER EDIT/.test(srcdoc), 'debounced preview reflects typed heading')
  const dirty = await page.evaluate(() => document.title.includes('•'))
  check(dirty, 'window title shows unsaved-change dot after editing')
  await page.screenshot({ path: join(shotDir, '01-edit-split.png') })

  step('dragging divider')
  const before = await page.evaluate(() => document.querySelector('.pane--editor')?.getBoundingClientRect().width)
  const box = await page.locator('.split-divider').boundingBox()
  if (!box) throw new Error('no .split-divider boundingBox')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x - 220, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(200)
  const after = await page.evaluate(() => document.querySelector('.pane--editor')?.getBoundingClientRect().width)
  check(after < before * 0.85, `split divider resizes editor pane (${Math.round(before)}→${Math.round(after)}px)`)
  await page.screenshot({ path: join(shotDir, '02-resized.png') })

  step('toggling to WYSIWYG')
  await page.evaluate(() => document.querySelector('.tbtn--mode')?.click())
  await page.waitForTimeout(600)
  const wysiwygText = await page.evaluate(() => document.querySelector('.wysiwyg-host .ProseMirror')?.textContent ?? '')
  check(/DRIVER EDIT/.test(wysiwygText), 'typed heading survives Raw→WYSIWYG switch (non-destructive)')
  await page.screenshot({ path: join(shotDir, '03-wysiwyg-after-edit.png') })
} catch (err) {
  log('ERROR: ' + (err?.stack ?? err))
  failed = true
} finally {
  clearTimeout(watchdog)
  if (app) await app.close().catch(() => {})
}

console.log('  ' + (failed ? 'PHASE2: FAIL' : 'PHASE2: PASS'))
process.exit(failed ? 1 : 0)
