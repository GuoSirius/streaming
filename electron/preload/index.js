const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronMainBridge', {
  node: () => process.versions.node,
  chrome: () => process.versions.chrome,
  electron: () => process.versions.electron,
  ping: () => ipcRenderer.invoke('ping')
})
