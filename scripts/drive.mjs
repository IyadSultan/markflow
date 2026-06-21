// Launch and drive the real built MarkFlow app with Playwright's _electron.
// Opens a sample file, exercises view modes + dark mode, and screenshots each.
// Usage: node scripts/drive.mjs [path-to-md]
import { _electron as electron } from 'playwright-core'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sample = resolve(process.argv[2] || join(root, 'samples/welcome.md'))
const shotDir = process.env.SCREENSHOT_DIR || '/tmp/shots'
mkdirSync(shotDir, { recursive: true })

const electronBin = join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')

const log = (...a) => console.log(' ', ...a)

const app = await electron.launch({
  executablePath: electronBin,
  args: [root, sample],
  timeout: 30_000
})

const page = await app.firstWindow()
await page.waitForSelector('.preview-frame', { timeout: 15_000 })
// Give the file-open IPC + render a beat to settle.
await page.waitForTimeout(1200)

const shot = async (name) => {
  const f = join(shotDir, name + '.png')
  await page.screenshot({ path: f })
  log('screenshot:', f)
}

const clickText = async (text) => {
  const r = await page.evaluate((t) => {
    const els = [...document.querySelectorAll('button')]
    const el = els.find((e) => e.textContent?.trim() === t)
    if (!el) return 'NOT_FOUND'
    el.click()
    return 'OK'
  }, text)
  log('click', JSON.stringify(text), '→', r)
}

log('title:', await page.evaluate(() => document.title))
log('view buttons:', await page.evaluate(() =>
  [...document.querySelectorAll('.seg')].map((b) => b.textContent)
))

await shot('01-preview')

await clickText('Split')
await page.waitForTimeout(400)
await shot('02-split')

// Toggle dark mode via the theme button (sun/moon icon).
await page.evaluate(() => document.querySelector('.btn--icon')?.click())
await page.waitForTimeout(400)
log('theme attr:', await page.evaluate(() => document.documentElement.getAttribute('data-theme')))
await shot('03-split-dark')

await clickText('Preview')
await page.waitForTimeout(400)
await shot('04-preview-dark')

// Raw editor (editor-only view) with the formatting toolbar.
await clickText('Editor')
await page.waitForTimeout(400)
log('toolbar buttons:', await page.evaluate(() => document.querySelectorAll('.toolbar .tbtn').length))
await shot('05-raw-editor')

// Toggle to WYSIWYG (Rich) mode and confirm TipTap rendered rich content.
await page.evaluate(() => document.querySelector('.tbtn--mode')?.click())
await page.waitForTimeout(700)
const wysiwyg = await page.evaluate(() => ({
  hasProseMirror: !!document.querySelector('.wysiwyg-host .ProseMirror'),
  headings: document.querySelectorAll('.wysiwyg-host .ProseMirror h1, .wysiwyg-host .ProseMirror h2').length,
  hasTable: !!document.querySelector('.wysiwyg-host .ProseMirror table'),
  modeLabel: document.querySelector('.tbtn--mode')?.textContent
}))
log('wysiwyg:', JSON.stringify(wysiwyg))
await shot('06-wysiwyg')

log('DONE')
await app.close()
