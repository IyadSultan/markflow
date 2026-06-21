// Render scripts/icon.html to build/icon.png (1024×1024, with alpha) using
// Electron's canvas. Run: node_modules/.bin/electron scripts/gen-icon.mjs
import { app, BrowserWindow } from 'electron'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
app.disableHardwareAcceleration()

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1024,
    height: 1024,
    show: false,
    transparent: true,
    frame: false,
    webPreferences: { offscreen: false }
  })
  await win.loadFile(join(root, 'scripts/icon.html'))
  // Wait for the async canvas draw to finish.
  for (let i = 0; i < 50; i++) {
    const done = await win.webContents.executeJavaScript('window.__done === true')
    if (done) break
    await new Promise((r) => setTimeout(r, 100))
  }
  const dataUrl = await win.webContents.executeJavaScript('window.__iconDataUrl')
  const b64 = String(dataUrl).replace(/^data:image\/png;base64,/, '')
  mkdirSync(join(root, 'build'), { recursive: true })
  writeFileSync(join(root, 'build/icon.png'), Buffer.from(b64, 'base64'))
  console.log('wrote build/icon.png', Buffer.from(b64, 'base64').length, 'bytes')
  app.exit(0)
})
