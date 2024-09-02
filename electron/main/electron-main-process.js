const path = require('node:path')

const { app, ipcMain, BrowserWindow } = require('electron')
const { initialize } = require('@electron/remote/main')

const electronConfig = require('electron-cfg')

const merge = require('lodash/merge')
const last = require('lodash/last')
const isNil = require('lodash/isNil')
const isFunction = require('lodash/isFunction')

const { name } = require('../../package.json')

require('../preload/environment')

const { isDev, electronDebug } = require('../vendors/main-vendors')
const electronLog = require('../preload/electron-log')
const createBrowserWindow = require('../preload/browser-window')
const {
  getLinkUrl,
  getAppConfig,
  isWithProtocol,
  stringifyQueryString,
  getEntryInformation,
  modifyAutoUpdateURL,
  switchAppCommandLine,
  protocolWakeup
} = require('../preload/electron-path')

const autoLaunch = require('./auto-launch')
const autoUpdate = require('./auto-update')

const handleSessionProtocol = require('./session-protocol')

const electronReloader = require('./electron-reloader')
const electronDevtoolsInstaller = require('./electron-devtools-installer')

const {
  IS_DEBUG,
  ENABLE_APPLICATION_LOG,
  INDEX_FILE_URL,
  ENTRY_QUERY_STRING,
  USE_ELECTRON_SERVE,
  ALLOW_HTTP_AS_SECURE_PROTOCOL,
  ALLOW_AUTO_LAUNCH,
  DESKTOP_UPDATE_URL,
  SESSION_PARTITION,
  BROWSER_WINDOW_OPTIONS
} = getAppConfig()

const allowUseServe = USE_ELECTRON_SERVE === true ? !isWithProtocol(INDEX_FILE_URL) : isNil(USE_ELECTRON_SERVE)

let loadURL = null
let mainWindow = null
let hasInitialized = false

initialize()

function createMainWindow() {
  if (mainWindow) return mainWindow

  const windowConfig = electronConfig.window()

  const options = merge(
    { title: name },
    BROWSER_WINDOW_OPTIONS,
    windowConfig.options(),
    { webPreferences: { partition: SESSION_PARTITION || void 0 } }
  )

  mainWindow = createBrowserWindow(options)

  windowConfig.assign(mainWindow)

  if (allowUseServe && isFunction(loadURL)) loadURL(mainWindow, ENTRY_QUERY_STRING)
  else if (isWithProtocol(INDEX_FILE_URL)) mainWindow.loadURL(getLinkUrl(INDEX_FILE_URL, ENTRY_QUERY_STRING))
  else mainWindow.loadURL(getEntryInformation(INDEX_FILE_URL, true) + stringifyQueryString(ENTRY_QUERY_STRING, true))

  if (!options.fullscreen) mainWindow.setFullScreen(false)

  if (isDev) mainWindow.webContents.openDevTools()
  else {
    const deepLinkUrl = process.argv[1]
    const workingDirectory = path.dirname(process.argv[0])

    protocolWakeup(mainWindow, deepLinkUrl, null, process.argv, workingDirectory)
  }

  return mainWindow
}

function initializeApplication() {
  if (hasInitialized) return

  hasInitialized = true

  const gotTheLock = app.requestSingleInstanceLock()

  // If it failed to obtain the lock,
  // you can assume that another instance of your application is already running with the lock and exit immediately.
  if (!gotTheLock) return void app.quit()

  // if (isDev) electronReloader()

  switchAppCommandLine()

  if (allowUseServe) {
    loadURL = handleSessionProtocol({ scheme: name, file: INDEX_FILE_URL, partition: SESSION_PARTITION }, USE_ELECTRON_SERVE, ALLOW_HTTP_AS_SECURE_PROTOCOL)
  } else if (ALLOW_HTTP_AS_SECURE_PROTOCOL) handleSessionProtocol(null, USE_ELECTRON_SERVE, ALLOW_HTTP_AS_SECURE_PROTOCOL)

  if (!isDev) {
    modifyAutoUpdateURL(DESKTOP_UPDATE_URL)

    autoUpdate()

    if (ALLOW_AUTO_LAUNCH) autoLaunch(name)
  }

  if (isDev || IS_DEBUG || ENABLE_APPLICATION_LOG) {
    electronDebug({ isEnabled: true, showDevTools: isDev })
    electronDevtoolsInstaller()
  }

  if (IS_DEBUG) electronLog.log('initializeApplication', process.argv)

  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(name, process.execPath, [path.resolve(process.argv[1])])
    }
  } else app.setAsDefaultProtocolClient(name)

  // Windows 和 Linux
  app.on('second-instance', (event, argv, workingDirectory, additionalData) => {
    // 用户正在尝试运行第二个实例，我们需要让焦点指向我们的窗口
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()

      mainWindow.focus()
    }

    if (!isDev) {
      // 命令行是一个字符串数组，其中最后一个元素是深度链接的URL。
      const deepLinkUrl = last(argv)

      if (IS_DEBUG) {
        electronLog.info(deepLinkUrl, argv, workingDirectory)
        electronLog.info('Welcome Back', `You arrived from: ${deepLinkUrl}`)
      }

      protocolWakeup(mainWindow, deepLinkUrl, event, argv, workingDirectory, additionalData)
    }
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

    if (IS_DEBUG) electronLog.info('欢迎回来', `导向自: ${url}`)
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}

exports = module.exports = initializeApplication

exports.initializeApplication = initializeApplication

exports.createMainWindow = createMainWindow
