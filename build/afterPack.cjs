// electron-builder afterPack hook: ad-hoc code-sign the macOS .app.
// Without an Apple Developer identity, electron-builder leaves only the linker's
// partial signature (identifier "Electron", resources unsealed), which can fail
// to launch. A full ad-hoc sign here seals the bundle with the real identifier
// so the unsigned build still runs (after the one-time Gatekeeper right-click).
const { execSync } = require('node:child_process')
const { join } = require('node:path')

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return
  const appPath = join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`)
  execSync(`codesign --force --deep --sign - ${JSON.stringify(appPath)}`, { stdio: 'inherit' })
  console.log(`afterPack: ad-hoc signed ${appPath}`)
}
