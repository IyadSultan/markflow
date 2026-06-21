// Headless smoke test: boot the built renderer in a hidden Electron window with
// the real preload, assert the app mounts and the preview frame renders, then
// exercise the native printToPDF path end-to-end. Run with:
//   node_modules/.bin/electron test/smoke-electron.mjs
import { app, BrowserWindow } from 'electron'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFileSync, statSync } from 'node:fs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let failed = false
const fail = (msg) => {
  console.error('  ✗', msg)
  failed = true
}

app.disableHardwareAcceleration()

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      preload: join(root, 'out/preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.webContents.on('render-process-gone', (_e, d) => fail('renderer gone: ' + d.reason))

  await win.loadFile(join(root, 'out/renderer/index.html'))
  // allow React to mount and the preview iframe to render
  await new Promise((r) => setTimeout(r, 800))

  const checks = await win.webContents.executeJavaScript(`(() => {
    const frame = document.querySelector('.preview-frame');
    const srcdoc = frame?.getAttribute('srcdoc') ?? '';
    return {
      hasApi: !!window.api,
      hasPathForFile: typeof window.api?.pathForFile === 'function',
      mounted: !!document.querySelector('#root')?.childElementCount,
      hasPreviewFrame: !!frame,
      previewRenderedHeading: /<h1[^>]*>Untitled Document<\\/h1>/.test(srcdoc),
      previewSandboxed: (frame?.getAttribute('sandbox') ?? '').indexOf('allow-same-origin') === -1,
      title: document.title
    };
  })()`)

  console.log('  checks:', JSON.stringify(checks))
  if (!checks.hasApi) fail('window.api missing (preload/contextBridge)')
  if (!checks.hasPathForFile) fail('window.api.pathForFile missing')
  if (!checks.mounted) fail('React root did not mount')
  if (!checks.hasPreviewFrame) fail('preview iframe not rendered')
  if (!checks.previewRenderedHeading) fail('markdown→preview pipeline did not render heading')
  if (!checks.previewSandboxed) fail('preview iframe is not sandboxed')
  if (!/MarkFlow/.test(checks.title)) fail('window title not set')

  try {
    const pdf = await win.webContents.printToPDF({ pageSize: 'A4', printBackground: true })
    const out = join(root, 'out/smoke.pdf')
    writeFileSync(out, pdf)
    const bytes = statSync(out).size
    console.log('  printToPDF bytes:', bytes)
    if (bytes < 1000) fail('PDF suspiciously small')
  } catch (err) {
    fail('printToPDF threw: ' + (err?.message ?? err))
  }

  console.log(failed ? 'SMOKE: FAIL' : 'SMOKE: PASS')
  win.destroy()
  app.exit(failed ? 1 : 0)
})

setTimeout(() => {
  console.error('SMOKE: TIMEOUT')
  app.exit(2)
}, 20000)
