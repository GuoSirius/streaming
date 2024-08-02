const path = require('node:path')

const { BrowserWindow } = require('electron')
const { enable } = require('@electron/remote/main')

const electronConfig = require('electron-cfg')

const merge = require('lodash/merge')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isPlainObject = require('lodash/isPlainObject')

function createBrowserWindow(options) {
  if (isString(options)) options = { webPreferences: { preload: options } }
  else if (isBoolean(options)) options = { fullscreen: options }
  else if (!isPlainObject(options)) options = {}

  const windowConfig = electronConfig.window()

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
  }, options, windowConfig.options())

  const browserWindow = new BrowserWindow(options)

  const { webContents } = browserWindow

  enable(webContents)

  browserWindow.setMenu(null)
  browserWindow.removeMenu()
  browserWindow.setMenuBarVisibility(false)

  windowConfig.assign(browserWindow)

  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  return browserWindow
}

exports = module.exports = createBrowserWindow

exports.createBrowserWindow = createBrowserWindow
