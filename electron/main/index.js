// require('@babel/register')

const path = require('node:path')

const { app, dialog, ipcMain, BrowserWindow } = require('electron')
const { enable, initialize } = require('@electron/remote/main')

// const electronServe = require('electron-serve')
const { autoUpdater } = require('electron-updater')
// const { isDev } = require('electron-util')
// import { isDev } from 'electron-util'

const { name } = require('../../package.json')

let mainWindow = null

initialize()
autoUpdate()
initializeApplication()

// as early as possible in the main process execution (before the app.ready event).
// if (require('electron-squirrel-startup')) app.quit()

// const loadURL = electronServe({ partition1: name, scheme: name, hostname: '-', file: 'index.html', directory: './', isCorsEnabled: true });

function createBrowserWindow() {
  const browserWindow = new BrowserWindow({
    title: name,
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
  })

  enable(browserWindow.webContents)

  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  return browserWindow
}

function createMainWindow() {
  if (mainWindow) return mainWindow

  mainWindow = createBrowserWindow()

  // loadURL(mainWindow)
  mainWindow.loadFile('index.html')

  // if (isDev) mainWindow.webContents.openDevTools()

  return mainWindow
}

function initializeApplication() {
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
    dialog.showErrorBox('Welcome Back', `You arrived from: ${commandLine.pop()}`)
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
    dialog.showErrorBox('欢迎回来', `导向自: ${url}`)
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}

function autoUpdate() {
  autoUpdater.checkForUpdatesAndNotify()

  autoUpdater.on('error', error => {})
  autoUpdater.on('checking-for-update', () => {})
  autoUpdater.on('update-not-available', information => {})
  autoUpdater.on('update-available', information => {})
  autoUpdater.on('download-progress', progressInformation => {})
  autoUpdater.on('update-downloaded', information => {})
}

