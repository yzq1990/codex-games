'use strict'
const { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')
const { origin, resolveAsset, types } = require('./resources.cjs')

const title = '山河行 · 驿路疑云'
const csp = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "connect-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
].join('; ')

app.setName('Skylands')
app.enableSandbox()
protocol.registerSchemesAsPrivileged([{
  scheme: 'skylands',
  privileges: { standard: true, secure: true, supportFetchAPI: true },
}])

let win
const trusted = e => win && !win.isDestroyed() && e.sender === win.webContents &&
  e.senderFrame === win.webContents.mainFrame &&
  resolveAsset(e.senderFrame.url) === 'index.html'

async function launch() {
  protocol.handle('skylands', async request => {
    const name = resolveAsset(request.url)
    if (!name || request.method !== 'GET') return new Response(null, { status: 404 })
    try {
      const bytes = await fs.readFile(path.join(__dirname, 'game', name))
      return new Response(bytes, { headers: {
        'Content-Type': types[path.extname(name).slice(1)],
        'Content-Security-Policy': csp,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      } })
    } catch {
      return new Response(null, { status: 404 })
    }
  })

  Menu.setApplicationMenu(null)
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((_wc, _permission, reply) => reply(false))
  ses.setPermissionCheckHandler(() => false)
  ses.on('will-download', event => event.preventDefault())
  const w = win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 600,
    useContentSize: true, show: false, backgroundColor: '#102931',
    title, autoHideMenuBar: true, icon: path.join(__dirname,'game','icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true,
      nodeIntegration: false, sandbox: true, devTools: false,
      webviewTag: false, webSecurity: true, spellcheck: false,
    },
  })
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  w.webContents.on('will-navigate', (event, target) => {
    if (resolveAsset(target) !== 'index.html') event.preventDefault()
  })
  w.webContents.on('will-attach-webview', event => event.preventDefault())
  w.webContents.on('render-process-gone', (_event, info) => {
    if (info.reason === 'clean-exit' || w.isDestroyed()) return
    dialog.showErrorBox(title, '画面进程已停止。请重新启动游戏，从最近的自动存档继续。')
    w.destroy()
  })
  w.on('close', () => ses.flushStorageData())
  w.once('ready-to-show', () => w.show())
  ipcMain.on('sky:quit', event => { if (trusted(event)) app.quit() })
  ipcMain.handle('sky:is-fullscreen', event => !!trusted(event) && w.isFullScreen())
  ipcMain.handle('sky:fullscreen', (event, on) => {
    if (!trusted(event) || typeof on !== 'boolean') return false
    w.setFullScreen(on)
    return true
  })
  ipcMain.handle('sky:save-as', async (event, json) => {
    if (!trusted(event) || typeof json !== 'string' || json.length > 1024 * 1024) return false
    try {
      if (JSON.parse(json)?.version !== 1) return false
      const { canceled, filePath } = await dialog.showSaveDialog(w, {
        title: '导出游戏存档', defaultPath: 'Skylands.json',
        filters: [{ name: '山河行存档', extensions: ['json'] }],
        properties: ['showOverwriteConfirmation'],
      })
      if (canceled || !filePath || path.extname(filePath).toLowerCase() !== '.json') return false
      await fs.writeFile(filePath, json, 'utf8')
      return true
    } catch {
      return false
    }
  })
  await w.loadURL(origin)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(launch).catch(() => {
    dialog.showErrorBox(title, '无法打开离线游戏资源，请验证安装文件后重试。')
    app.quit()
  })
}
