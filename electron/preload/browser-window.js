const path = require('node:path')

const electron = require('electron')
const { enable } = require('@electron/remote/main')

const merge = require('lodash/merge')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isPlainObject = require('lodash/isPlainObject')

let remote = null
let BrowserWindow = electron.BrowserWindow

try {
  remote = require('@electron/remote')
  BrowserWindow = remote?.BrowserWindow || BrowserWindow
} catch {
  // TODO 正运行在主进程
  remote = null
}

function getRemote() {
  return remote
}

function getElectron() {
  return electron
}

function createBrowserWindow(options) {
  if (isString(options)) options = { webPreferences: { preload: options } }
  else if (isBoolean(options)) options = { fullscreen: options }
  else if (!isPlainObject(options)) options = {}

  options = merge({
    title: 'Electron',
    width: 800,
    height: 600,
    show: false,
    center: true,
    movable: true,
    resizable: true,
    fullscreen: false,
    alwaysOnTop: false,
    useContentSize: true,
    autoHideMenuBar: true,
    paintWhenInitiallyHidden: true,
    backgroundColor: '#80ffff',
    // titleBarStyle: 'hidden',
    // transparent: true,
    // frame: false,
    opacity: 1,
    webPreferences: {
      defaultEncoding: 'UTF-8',
      autoplayPolicy: 'no-user-gesture-required',
      preload: path.join(__dirname, '../preload/index.js'),
      sandbox: false,
      nodeIntegration: true,
      nodeIntegrationInSubFrames: true,
      webSecurity: false,
      enableRemoteModule: true,
      allowRunningInsecureContent: true,
      plugins: true,
      webviewTag: true,
      scrollBounce: true,
      contextIsolation: true,
      enablePreferredSizeMode: true
    }
  }, options)

  const browserWindow = new BrowserWindow(options)

  const { webContents } = browserWindow

  enable(webContents)

  browserWindow.setMenu(null)
  browserWindow.removeMenu()
  browserWindow.setMenuBarVisibility(false)

  webContents.on('select-client-certificate', (e, url, certificateList, callback) => {
    e.preventDefault()

    callback(certificateList[0])
  })

  webContents.on('certificate-error', (e, url, error, certificate, callback) => {
    e.preventDefault()

    const allowCertificate = true

    callback(allowCertificate)
  })

  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  browserWindow.on('focus', () => {
    browserWindow.flashFrame(false)
  })

  return browserWindow
}

exports = module.exports = createBrowserWindow

exports.createBrowserWindow = createBrowserWindow

exports.getRemote = getRemote
exports.getElectron = getElectron
