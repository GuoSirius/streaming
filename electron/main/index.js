const path = require('node:path')

const { app, ipcMain, BrowserWindow } = require('electron')
const { initialize } = require('@electron/remote/main')
const electronConfig = require('electron-cfg')

const merge = require('lodash/merge')

const { name } = require('../../package.json')

require('../preload/environment')

const { isDev, electronDebug } = require('../vendors/main-vendors')
const electronLog = require('../preload/electron-log')
const createBrowserWindow = require('../preload/browser-window')
const { getAppConfig, getEntryInformation, modifyAutoUpdateURL, switchAppCommandLine } = require('../preload/electron-path')

const autoLaunch = require('./auto-launch')
const autoUpdate = require('./auto-update')

const handleProtocolSession = require('./protocol-session')

const electronReloader = require('./electron-reloader')
const electronDevtoolsInstaller = require('./electron-devtools-installer')

const { IS_DEBUG, USE_ELECTRON_SERVE, INDEX_FILE_URL, DESKTOP_UPDATE_URL, BROWSER_WINDOW_OPTIONS } = getAppConfig()

let mainWindow = null

initialize()
electronReloader()

if (!isDev) {
  modifyAutoUpdateURL(DESKTOP_UPDATE_URL)

  autoUpdate()
  autoLaunch(name)
}

if (isDev || IS_DEBUG) {
  electronDebug({ isEnabled: true, showDevTools: isDev })
  electronDevtoolsInstaller()
}

const loadURL = handleProtocolSession({ scheme: name, file: INDEX_FILE_URL })

initializeApplication()

function createMainWindow() {
  if (mainWindow) return mainWindow

  const windowConfig = electronConfig.window()

  const options = merge({ title: name }, windowConfig.options(), BROWSER_WINDOW_OPTIONS)

  mainWindow = createBrowserWindow(options)

  windowConfig.assign(mainWindow)

  let filename = INDEX_FILE_URL
  let allowUseServe = false

  if (!/^(?:(https?|file):)?\/\//i.test(filename)) {
    if (!USE_ELECTRON_SERVE) filename = getEntryInformation(filename, true)

    allowUseServe = true
  }

  if (USE_ELECTRON_SERVE && allowUseServe) loadURL(mainWindow)
  else mainWindow.loadURL(filename)

  if (!options.fullscreen) mainWindow.setFullScreen(false)

  if (isDev) mainWindow.webContents.openDevTools()

  return mainWindow
}

function initializeApplication() {
  switchAppCommandLine()

  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(name, process.execPath, [path.resolve(process.argv[1])])
    }
  } else app.setAsDefaultProtocolClient(name)

  const gotTheLock = app.requestSingleInstanceLock()

  if (!gotTheLock) return app.quit()

  // Windows 和 Linux
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // 用户正在尝试运行第二个实例，我们需要让焦点指向我们的窗口
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()

      mainWindow.focus()
    }

    // 命令行是一个字符串数组，其中最后一个元素是深度链接的URL。
    electronLog.info(commandLine, workingDirectory)
    electronLog.info('Welcome Back', `You arrived from: ${commandLine.pop()}`)
  })

  app.whenReady().then(() => {
    createMainWindow()

    ipcMain.handle('ping', () => 'pong')

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })

  // MacOS
  app.on('open-url', (event, url) => {
    event.preventDefault()

    electronLog.info('欢迎回来', `导向自: ${url}`)
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
