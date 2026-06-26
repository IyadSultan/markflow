import { Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import { getPref, setPref } from './prefs'

type GetWindow = () => BrowserWindow | null

/**
 * A command sent from a menu item to the renderer over the `menu:command`
 * channel. The renderer owns the actual behaviour (open/save/export/view), so
 * menus, toolbar buttons, and shortcuts all share one code path.
 */
export interface MenuCommand {
  command: string
  payload?: unknown
}

const isMac = process.platform === 'darwin'

export function buildMenu(getWindow: GetWindow): void {
  const send = (command: string, payload?: unknown): void => {
    getWindow()?.webContents.send('menu:command', { command, payload } satisfies MenuCommand)
  }

  const recent = getPref('recentFiles')
  const recentSubmenu: MenuItemConstructorOptions[] =
    recent.length === 0
      ? [{ label: 'No Recent Files', enabled: false }]
      : recent.map((p) => ({ label: p, click: () => send('open-recent', p) }))

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: 'appMenu' as const }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New', accelerator: 'CmdOrCtrl+N', click: () => send('new') },
        { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: () => send('open') },
        { label: 'Open Recent', submenu: recentSubmenu },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => send('save') },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => send('save-as') },
        { type: 'separator' },
        {
          label: 'Export',
          submenu: [
            { label: 'Export as PDF…', accelerator: 'CmdOrCtrl+Shift+P', click: () => send('export-pdf') },
            { label: 'Export as HTML…', accelerator: 'CmdOrCtrl+Shift+H', click: () => send('export-html') }
          ]
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        { label: 'Copy as HTML', click: () => send('copy-as-html') },
        { type: 'separator' },
        { label: 'Find', accelerator: 'CmdOrCtrl+F', click: () => send('find') },
        {
          label: 'Find and Replace',
          accelerator: isMac ? 'Cmd+Alt+F' : 'Ctrl+H',
          click: () => send('replace')
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Editor Only', accelerator: 'CmdOrCtrl+1', click: () => send('view', 'editor') },
        { label: 'Preview Only', accelerator: 'CmdOrCtrl+2', click: () => send('view', 'preview') },
        { label: 'Split View', accelerator: 'CmdOrCtrl+3', click: () => send('view', 'split') },
        { type: 'separator' },
        {
          label: 'Toggle Editor Mode (Raw / Rich Text)',
          accelerator: 'CmdOrCtrl+E',
          click: () => send('toggle-editor-mode')
        },
        {
          label: 'Focus Mode',
          accelerator: isMac ? 'Cmd+Shift+F' : 'F11',
          click: () => send('focus')
        },
        {
          label: 'Show Table of Contents',
          accelerator: 'CmdOrCtrl+Shift+T',
          click: () => send('toggle-toc')
        },
        { type: 'separator' },
        {
          label: 'Toggle Dark Mode',
          accelerator: 'CmdOrCtrl+Shift+D',
          click: () => {
            const next = getPref('theme') === 'dark' ? 'light' : 'dark'
            setPref('theme', next)
            send('set-theme', next)
          }
        },
        { type: 'separator' },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', click: () => send('zoom-in') },
        // Hidden duplicates so every "zoom in/out" key works (accelerators on
        // hidden items still fire on macOS): '=' (no Shift) and the numeric keypad.
        { label: 'Zoom In (=)', accelerator: 'CmdOrCtrl+=', visible: false, click: () => send('zoom-in') },
        { label: 'Zoom In (numpad)', accelerator: 'CmdOrCtrl+numadd', visible: false, click: () => send('zoom-in') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => send('zoom-out') },
        { label: 'Zoom Out (numpad)', accelerator: 'CmdOrCtrl+numsub', visible: false, click: () => send('zoom-out') },
        { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', click: () => send('zoom-reset') },
        { type: 'separator' },
        { role: 'toggleDevTools' }
      ]
    },
    ...(isMac ? [{ role: 'windowMenu' as const }] : []),
    {
      role: 'help',
      submenu: [
        { label: 'About MarkFlow', click: () => send('about') },
        { label: 'Keyboard Shortcuts', click: () => send('shortcuts') }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
