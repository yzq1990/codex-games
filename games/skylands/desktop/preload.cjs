const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('skylandsDesktop', {
  quit: () => ipcRenderer.send('sky:quit'),
  fullscreen: (on) => ipcRenderer.invoke('sky:fullscreen', on),
  isFullscreen: () => ipcRenderer.invoke('sky:is-fullscreen'),
  exportSave: (json) => ipcRenderer.invoke('sky:save-as', json),
})
