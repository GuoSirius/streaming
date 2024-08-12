const { ipcRenderer, contextBridge } = require('electron')
const { app } = require('@electron/remote')

require('electron-log/preload')

const upperFirst = require('lodash/upperFirst')
const isFunction = require('lodash/isFunction')

require('./environment')

const electronPath = require('./electron-path')
const browserWindow = require('./browser-window')

const { getRemote } = browserWindow
const { PROROCOL_WAKEUP_NOTIFICATION_EVENT, getPreloadContextBridge } = electronPath

const ipcMain = getRemote('ipcMain')

const IPC_METHOD_LISTS = [
  'on',
  'off',
  'once',
  'addListener',
  'removeListener',
  'removeAllListeners',
  'send',
  'invoke',
  'sendSync',
  'postMessage',
  'sendToHost',
  // Main
  'handle',
  'handleOnce',
  'removeHandler',
]

const electronAPI = {
  node: () => process.versions.node,
  chrome: () => process.versions.chrome,
  electron: () => process.versions.electron,
  ping: () => ipcRenderer.invoke('ping'),
  getName: () => app.getName(),
  getVersion: () => app.getVersion(),
  handleProtocolWakeup,
  ...getPreloadContextBridge(),
  ...electronPath,
  ...browserWindow
}

IPC_METHOD_LISTS.forEach(methodName => {
  const method = ipcRenderer[methodName]

  if (!isFunction(method)) return

  electronAPI[methodName] = method
})

IPC_METHOD_LISTS.forEach(methodName => {
  const method = ipcMain?.[methodName]

  if (!isFunction(method)) return

  if (isFunction(electronAPI[methodName])) electronAPI[methodName] = method

  electronAPI[`ipcm${upperFirst(methodName)}`] = method
})

function handleProtocolWakeup(callback) {
  if (!isFunction(callback)) return false

  ipcRenderer.on(PROROCOL_WAKEUP_NOTIFICATION_EVENT, callback)

  return true
}

contextBridge.exposeInMainWorld('electronMainBridge', electronAPI)
