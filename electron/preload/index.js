const { ipcRenderer, contextBridge } = require('electron')
const { app } = require('@electron/remote')

require('electron-log/preload')

require('./environment')

const electronPath = require('./electron-path')
const browserWindow = require('./browser-window')

const { getPreloadContextBridge } = electronPath

contextBridge.exposeInMainWorld('electronMainBridge', {
  node: () => process.versions.node,
  chrome: () => process.versions.chrome,
  electron: () => process.versions.electron,
  ping: () => ipcRenderer.invoke('ping'),
  getName: () => app.getName(),
  getVersion: () => app.getVersion(),
  getPath: name => app.getPath(name),
  getAppPath: () => app.getAppPath(),
  ...getPreloadContextBridge(),
  ...electronPath,
  ...browserWindow
})
