const path = require('node:path')

const electron = require('electron')
const { enable } = require('@electron/remote/main')

const merge = require('lodash/merge')
const cloneDeep = require('lodash/cloneDeep')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

const { isWithProtocol } = require('./electron-path')

let remote = null
let app = electron.app
let BrowserWindow = electron.BrowserWindow

try {
  remote = require('@electron/remote')
  app = remote?.app || app
  BrowserWindow = remote?.BrowserWindow || BrowserWindow
} catch {
  // TODO 正运行在主进程
  remote = null
}

function getRemote(moduleName) {
  if (!moduleName || !isString(moduleName)) {
    return moduleName === true ? remote ?? electron : remote
  }

  return remote?.[moduleName] ?? getElectron(moduleName)
}

function getElectron(moduleName) {
  if (!moduleName || !isString(moduleName)) return electron

  return electron?.[moduleName]
}

function createBrowserWindow(options, winURL = '') {
  if (isString(options)) options = { webPreferences: { preload: options } }
  else if (isBoolean(options)) options = { fullscreen: options }
  else if (!isPlainObject(options)) options = {}

  // url.fileURLToPath(new URL('../preload/index.mjs', import.meta.url))
  const preloadFilename = path.join(__dirname, '../preload/index.js')

  options = merge({
    title: 'Electron',
    width: 960,
    height: 640,
    minWidth: 480,
    minHeight: 360,
    show: false,
    center: true,
    movable: true,
    resizable: true,
    fullscreen: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    useContentSize: true,
    autoHideMenuBar: true,
    acceptFirstMouse: true,
    disableAutoHideCursor: true,
    paintWhenInitiallyHidden: true, // Setting this to false will cause the ready-to-show event to not fire.
    backgroundColor: '#f3f3f3',
    // https://www.electronjs.org/docs/latest/tutorial/window-customization#window-controls-overlay
    // titleBarOverlay: true,
    // titleBarOverlay: {
    //   height: 32, // 高度
    //   color: '#00000000', // 背景颜色
    //   symbolColor: 'rgba(0, 0, 0, 1)' // 图标颜色
    // },
    // titleBarStyle: 'hidden', // hidden hiddenInset customButtonsOnHover
    // transparent: true, // On Windows, does not work unless the window is frameless.
    // frame: false, // Specify false to create a frameless window. Default is true.
    opacity: 1,
    webPreferences: {
      // partition: 'persist:mine-session',
      defaultEncoding: 'UTF-8',
      defaultFontSize: 16,
      minimumFontSize: 0,
      zoomFactor: 1,
      autoplayPolicy: 'no-user-gesture-required',
      preload: preloadFilename,
      sandbox: false,
      devTools: true,
      nodeIntegration: true,
      nodeIntegrationInSubFrames: true,
      javascript: true,
      webSecurity: false,
      enableRemoteModule: true,
      allowRunningInsecureContent: true,
      webgl: true,
      images: true,
      plugins: true,
      offscreen: false,
      webviewTag: true,
      safeDialogs: false,
      enableWebSQL: true,
      scrollBounce: true,
      disableDialogs: false, // Overrides safeDialogs
      contextIsolation: true,
      navigateOnDragDrop: false,
      backgroundThrottling: true,
      textAreasAreResizable: true,
      enablePreferredSizeMode: true,
      disableHtmlFullscreenWindowResize: true
    }
  }, options)

  winURL = options.winURL || winURL
  delete options.winURL

  const { show, titleBarOverlay } = options

  const titleBarOverlayWidth = 136

  let titleBarOverlayHeight = 32

  if (isPlainObject(titleBarOverlay)) {
    titleBarOverlayHeight = Math.max(+titleBarOverlay.height || 0, 0) || titleBarOverlayHeight

    titleBarOverlay.height = titleBarOverlayHeight
  } else if (titleBarOverlay !== true) {
    titleBarOverlayHeight = Math.max(+titleBarOverlay || 0, 0)

    if (titleBarOverlayHeight) options.titleBarOverlay = { height: titleBarOverlayHeight, color: '#00000000' }
    else options.titleBarOverlay = false
  }

  const browserWindow = new BrowserWindow(options)

  const { webContents } = browserWindow

  enable(webContents)
  setPermission(webContents.session)

  browserWindow.setMenu(null)
  browserWindow.removeMenu()
  browserWindow.setMenuBarVisibility(false)

  if (winURL && isString(winURL)) {
    if (!isWithProtocol(winURL)) {
      const originURL = getOriginURL()

      if (!winURL.startsWith('/')) winURL = `/${winURL}`

      winURL = `${originURL}#${winURL}`
    }

    browserWindow.loadURL(winURL)
  }

  webContents.on('select-client-certificate', (e, url, certificateList, callback) => {
    e.preventDefault()

    callback(certificateList[0])
  })

  webContents.on('certificate-error', (e, url, error, certificate, callback) => {
    e.preventDefault()

    const allowCertificate = true

    callback(allowCertificate)
  })

  webContents.setWindowOpenHandler(details => {
    return {
      action: 'allow', // allow deny
      // By default, child windows are closed when their opener is closed. This can be changed by specifying outlivesOpener: true
      outlivesOpener: false,
      // overrideBrowserWindowOptions: cloneDeep(options),
      createWindow(webContentsViewOptions) {
        webContentsViewOptions = merge(options, webContentsViewOptions, { show })

        const browserWindow = createBrowserWindow(webContentsViewOptions)

        return browserWindow.webContents
      }
    }
  })

  webContents.on('did-finish-load', e => {
    webContents.insertCSS(`
      .electron-app-draggable-area,
      .electron-app-draggable-region,
      .electron-application-draggable-area,
      .electron-application-draggable-region {
        -webkit-app-region: drag;
        user-select: none;
        -webkit-user-select: none;
      }

      .electron-app-undraggable-area,
      .electron-app-undraggable-region,
      .electron-application-undraggable-area,
      .electron-application-undraggable-region {
        -webkit-app-region: no-drag;
        user-select: auto;
        -webkit-user-select: auto;
      }

      .electron-title-bar-overlay,
      .electron-title-bar-overlay-margin,
      .electron-title-bar-overlay-padding {
        --title-bar-overlay-width: ${titleBarOverlayWidth}px;
        --title-bar-overlay-height: ${titleBarOverlayHeight}px;
      }

      .electron-title-bar-overlay,
      .electron-title-bar-overlay-padding {
        padding-right: ${titleBarOverlayWidth}px !important;
      }

      .electron-title-bar-overlay-margin {
        margin-right: ${titleBarOverlayWidth}px !important;
      }
    `)
  })

  webContents.on('will-attach-webview', (e, webPreferences, params) => {
    if (!webPreferences.preload) webPreferences.preload = preloadFilename
  })

  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  browserWindow.on('focus', () => {
    browserWindow.flashFrame(false)
  })

  return browserWindow
}

function setPermission(session) {
  session.setCertificateVerifyProc?.((request, callback) => {
    const isAccepted = 0

    callback(isAccepted)
  })

  session.setPermissionRequestHandler?.((webContents, permission, callback) => {
    const allowRequest = true

    callback(allowRequest)
  })

  session.setPermissionCheckHandler?.((webContents, permission) => true)

  session.setDevicePermissionHandler?.((webContents, permission, requestOrigin, details) => true)

  session.setUSBProtectedClassesHandler?.(details => [])
}

function getCurrentWindow(withFocusedWindow = true) {
  let currentWindow = null

  if (remote) {
    currentWindow = remote.getCurrentWindow()
  } else if (withFocusedWindow) {
    const focusedWindow = BrowserWindow.getFocusedWindow()

    currentWindow = focusedWindow
  }

  return currentWindow
}

function getCurrentWebContents(withFocusedWebContents = true) {
  let currentWebContents = null

  if (remote) {
    currentWebContents = remote.getCurrentWebContents()
  } else if (withFocusedWebContents) {
    const currentWindow = getCurrentWindow(withFocusedWebContents)

    currentWebContents = currentWindow && currentWindow.webContents
  }

  return currentWebContents
}

function getWebContentsIdentifier(webContents, withFocused = true) {
  let webContentsIdentifier = 'unknown'

  webContents = webContents || getCurrentWebContents(withFocused)

  if (!webContents || !isFunction(webContents?.getType)) return webContentsIdentifier

  webContentsIdentifier = `${webContents.getType()}-${webContents.getOSProcessId()}-${webContents.getProcessId()}-${
    webContents.id
  }`

  return webContentsIdentifier
}

function getOriginURL(webContents, withFocused = true) {
  let url = ''

  webContents = webContents || getCurrentWebContents(withFocused)

  if (webContents) url = webContents.getURL().split('#')[0]

  return url || ''
}

function getScreen(isImmediate = false) {
  // APP Must Be Ready
  let erScreen = null
  const appIsReady = app.isReady()

  if (isImmediate) {
    if (appIsReady) erScreen = electron?.screen || remote?.screen

    return erScreen
  }

  return app.whenReady().then(() => {
    return electron?.screen || remote?.screen
  })
}

exports = module.exports = createBrowserWindow

exports.createBrowserWindow = createBrowserWindow

exports.getRemote = getRemote
exports.getElectron = getElectron

exports.setPermission = setPermission
exports.getCurrentWindow = getCurrentWindow
exports.getCurrentWebContents = getCurrentWebContents
exports.getWebContentsIdentifier = getWebContentsIdentifier
exports.getOriginURL = getOriginURL
exports.getScreen = getScreen
