// require('@babel/register')

const path = require('node:path')

const { app, ipcMain, BrowserWindow } = require('electron')
const { enable, initialize } = require('@electron/remote/main')

// const electronServe = require('electron-serve')

const { name } = require('../../package.json')

initialize()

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
  const mainWindow = createBrowserWindow()

  // loadURL(mainWindow)
  mainWindow.loadFile('index.html')

  mainWindow.webContents.openDevTools()

  return mainWindow
}

app.whenReady().then(() => {
  createMainWindow()

  ipcMain.handle('ping', () => 'pong')

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
