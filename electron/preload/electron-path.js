const path = require('node:path')

const fsExtra = require('fs-extra')

const electron = require('electron')

const merge = require('lodash/merge')
const once = require('lodash/once')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isObjectLike = require('lodash/isObjectLike')
const isPlainObject = require('lodash/isPlainObject')

const slash = require('./slash')
const nodeUtils = require('./node-utils')
const electronLog = require('./electron-log')

const {
  APP_CONFIG,
  BUILD_CONFIG,
  TRUTH_REGEXP,
  loadYAML,
  updateYAML,
  ensureDirSync,
  getEntryPath,
  getEntryExtendPath
} = nodeUtils

let remote = null
let app = electron.app
let ipcRenderer = electron.ipcRenderer
let BrowserWindow = electron.BrowserWindow

try {
  remote = require('@electron/remote')
  app = remote?.app || app
  ipcRenderer = remote?.ipcRenderer || ipcRenderer
  BrowserWindow = remote?.BrowserWindow || BrowserWindow
} catch {
  // TODO 正运行在主进程
  remote = null
}

const IS_ELECTRON_DEVELOPMENT = TRUTH_REGEXP.test(process.env.ELECTRON_IS_DEV) || !app.isPackaged

const PROROCOL_WAKEUP_NOTIFICATION_EVENT = 'protocol-wakeup-notification'

const appName = app.getName()
const appVersion = app.getVersion()

const appDataPath = getAppDataPath()
const userDataPath = getUserDataPath()

const contentPath = path.dirname(app.getPath('exe'))
const resourcePath = path.join(contentPath, 'resources')
const appPath = path.join(resourcePath, 'app.asar')

const { IS_DEBUG } = getAppConfig()

function getPath(name = 'appData') {
  return app.getPath(name)
}

function getAppDataPath() {
  return app.getPath('appData')
}

function getUserDataPath() {
  return app.getPath('userData')
}

function getSessionDataPath() {
  return app.getPath('sessionData')
}

function getAppPath() {
  const appPath = app.getAppPath()

  if (/app\.asar$/i.test(appPath)) return appPath

  return path.join(appPath, 'app.asar')
}

function getContentPath() {
  return path.dirname(getResourcePath())
}

function getResourcePath() {
  const resourcePath = path.dirname(getAppPath())

  if (/resources[/\\]*$/.test(resourcePath)) return resourcePath

  return path.join(resourcePath, 'resources')
}

function generateUserAppDataPathByType(appDataType = appName, isUserData = true, needSlash = false) {
  let filePath = appDataPath

  if (isUserData) filePath = userDataPath

  filePath = path.resolve(path.join(filePath, filename))

  // 目录不存在 则进行创建
  ensureDirSync(filePath)

  if (needSlash) filePath = slash(filePath)

  return filePath
}

function resolvePath(filename, isResource = true, needSlash = false) {
  let filePath = contentPath

  if (isResource) filePath = resourcePath

  filePath = path.resolve(filePath, filename)

  if (needSlash) filePath = slash(filePath)

  return filePath
}

function joinPath(filename, isResource = true, needSlash = false) {
  let filePath = contentPath

  if (isResource) filePath = resourcePath

  filePath = path.join(filePath, filename)

  if (needSlash) filePath = slash(filePath)

  return filePath
}

function realPath(filename, isResource = true, needSlash = false) {
  let filePath = contentPath

  if (isResource) filePath = resourcePath

  filePath = path.resolve(path.join(filePath, filename))

  if (needSlash) filePath = slash(filePath)

  return filePath
}

function realUserAppPath(filename, isUserData = true, needSlash = false) {
  let filePath = appDataPath

  if (isUserData) filePath = userDataPath

  filePath = path.resolve(path.join(filePath, filename))

  if (needSlash) filePath = slash(filePath)

  return filePath
}

function getAppConfig(needIncludeUserConfig = !IS_ELECTRON_DEVELOPMENT) {
  const DEFAULT_CONFIG_FILENAME = 'global-config'
  const DEFAULT_CONFIG_YAML = `${DEFAULT_CONFIG_FILENAME}.yaml`

  const entryPath = getEntryPath()

  // 全局 配置
  const resourceConfigFilename = realPath(DEFAULT_CONFIG_YAML)
  const userDataConfigFilename = realUserAppPath(DEFAULT_CONFIG_YAML)

  // 默认 配置
  const mineConfigFilename = path.resolve(path.join(__dirname, '../config/_mine.yaml'))
  const globalConfigFilename = path.resolve(path.join(__dirname, `../config/${DEFAULT_CONFIG_YAML}`))

  let buildConfigFilename = BUILD_CONFIG || DEFAULT_CONFIG_FILENAME
  buildConfigFilename = path.resolve(path.join(__dirname, `../config/${buildConfigFilename}.yaml`))

  let appConfigFilename = APP_CONFIG || DEFAULT_CONFIG_FILENAME
  appConfigFilename = path.resolve(path.join(__dirname, `../config/${appConfigFilename}.yaml`))

  // 应用 配置
  const entryMineConfigFilename = path.resolve(path.join(entryPath, 'extend/config/_mine.yaml'))
  const entryGlobalConfigFilename = path.resolve(path.join(entryPath, `extend/config/${DEFAULT_CONFIG_YAML}`))

  let entryAppConfigFilename = APP_CONFIG || DEFAULT_CONFIG_FILENAME
  entryAppConfigFilename = path.resolve(path.join(entryPath, `extend/config/${entryAppConfigFilename}.yaml`))

  // 加载 配置
  const resourceConfig = needIncludeUserConfig ? loadYAML(resourceConfigFilename) : {}
  const userDataConfig = needIncludeUserConfig ? loadYAML(userDataConfigFilename) : {}

  const mineConfig = loadYAML(mineConfigFilename)
  const buildConfig = loadYAML(buildConfigFilename)
  const appConfig = loadYAML(appConfigFilename)
  const globalConfig = loadYAML(globalConfigFilename)

  const entryMineConfig = loadYAML(entryMineConfigFilename)
  const entryAppConfig = loadYAML(entryAppConfigFilename)
  const entryGlobalConfig = loadYAML(entryGlobalConfigFilename)

  // 合并 配置
  const applicationConfig = merge(
    {},
    globalConfig,
    appConfig,
    buildConfig,
    mineConfig,
    entryGlobalConfig,
    entryAppConfig,
    entryMineConfig,
    userDataConfig,
    resourceConfig
  )

  return applicationConfig
}

function updateAppConfig(contentJSON = {}) {
  if (!isObjectLike(contentJSON)) contentJSON = {}

  const DEFAULT_CONFIG_FILENAME = 'global-config'
  const DEFAULT_CONFIG_YAML = `${DEFAULT_CONFIG_FILENAME}.yaml`

  const resourceConfigFilename = realPath(DEFAULT_CONFIG_YAML)
  const userDataConfigFilename = realUserAppPath(DEFAULT_CONFIG_YAML)

  const appConfig = getAppConfig()

  contentJSON = merge({}, appConfig, contentJSON)

  if (IS_ELECTRON_DEVELOPMENT) return contentJSON

  updateYAML(resourceConfigFilename, contentJSON, electronLog.error)
  updateYAML(userDataConfigFilename, contentJSON, electronLog.error)

  return contentJSON
}

function modifyAutoUpdateURL(electronUpdateUrl) {
  if (!electronUpdateUrl || !isString(electronUpdateUrl)) return false

  electronUpdateUrl = electronUpdateUrl.replace(/\/(?:[^./]+\.\w+)?$/, '')

  if (!electronUpdateUrl) return false

  const appUpdateYMLFilename = realPath('app-update.yml')

  const contentJSON = loadYAML(appUpdateYMLFilename, electronLog.error)

  contentJSON.url = electronUpdateUrl

  return updateYAML(appUpdateYMLFilename, contentJSON, electronLog.error)
}

function switchAppCommandLine(needSwitch = true) {
  if (!needSwitch) return

  if (!TRUTH_REGEXP.test(process.env?.ELECTRON_DISABLE_NODE_INTEGRATION_IN_SUB_FRAMES)) {
    app.commandLine.appendSwitch('allow-file-access')
    // app.commandLine.appendSwitch('disable-gpu-sandbox')
    app.commandLine.appendSwitch('disable-web-security') // 不遵守同源策略
    app.commandLine.appendSwitch('allow-insecure-localhost') // 允许忽略localhost上的TLS/SSL错误
    app.commandLine.appendSwitch('allow-http-screen-capture') // 允许非安全源使用屏幕捕获API和desktopCapture扩展API
    app.commandLine.appendSwitch('disable-site-isolation-trials')
    app.commandLine.appendSwitch('allow-legacy-extension-manifests') // 允许浏览器加载缺少现代清单的扩展
    app.commandLine.appendSwitch('allow-loopback-in-peer-connection') // 允许在网络列表中添加环回接口以进行对等连接
    app.commandLine.appendSwitch('unsafely-treat-insecure-origin-as-secure')
  }

  if (TRUTH_REGEXP.test(process.env?.ELECTRON_OLD_MACHINE_ADAPTIVE)) {
    app.commandLine.appendSwitch('no-sandbox')
    app.commandLine.appendSwitch('disable-gpu')
    app.commandLine.appendSwitch('disable-gpu-sandbox')
    app.commandLine.appendSwitch('disable-gpu-compositing')
    app.commandLine.appendSwitch('disable-gpu-rasterization')
    app.commandLine.appendSwitch('disable-software-rasterizer')

    try {
      app.disableHardwareAcceleration?.()
    } catch {
      // TODO only be called before app is ready
    }
  }
}

function getHandler(
  handler,
  handlerName = 'protocol-wakeup-handler',
  handlerPath = 'main',
  needCheckFile = false,
  allowPlainObject = false,
  allowLoadDefaultRoot = true
) {
  if (isFunction(handler)) return handler

  if (allowPlainObject && isPlainObject(handler)) return handler

  if (isBoolean(handlerPath)) {
    needCheckFile = handlerPath
    handlerPath = 'main'
  }

  if (isBoolean(handler)) {
    needCheckFile = handler
    handler = void 0
  } else if (isString(handler)) {
    if (handlerName !== 'protocol-wakeup-handler') handlerPath = handlerName

    handlerName = handler
    handler = void 0
  }

  handler = null

  const entryExtendPath = getEntryExtendPath()

  const handlerPathName = `${handlerPath}/${handlerName}`

  let handlerFilename = path.resolve(path.join(entryExtendPath, handlerPathName))

  if (!fsExtra.existsSync(handlerFilename)) {
    handlerFilename += '.js'

    if (allowLoadDefaultRoot && !fsExtra.existsSync(handlerFilename)) {
      try {
        handler = require(`../${handlerPathName}`)

        if (isFunction(handler)) return handler

        if (allowPlainObject && isPlainObject(handler)) return handler

        handler = null
      } catch (error) {
        handler = null

        if (IS_DEBUG) electronLog.error(handlerFilename, error)
      }

      return handler
    }

    // TODO 是否真的有必要判断文件类型？？？
    if (needCheckFile) {
      const stats = fsExtra.statSync(handlerFilename)

      if (!stats.isFile()) return null
    }
  }

  try {
    handler = require(handlerFilename)

    if (allowLoadDefaultRoot && !isFunction(handler)) handler = require(`../${handlerPathName}`)

    if (isFunction(handler)) return handler

    if (allowPlainObject && isPlainObject(handler)) return handler

    handler = null
  } catch (error) {
    handler = null

    if (IS_DEBUG) electronLog.error(handlerFilename, error)
  }

  return handler
}

function getPreloadContextBridge(preloadContextBridge, needCheckFile = false) {
  if (isPlainObject(preloadContextBridge)) return preloadContextBridge

  if (!isBoolean(preloadContextBridge) && !isFunction(preloadContextBridge)) preloadContextBridge = void 0

  preloadContextBridge = getHandler(preloadContextBridge, 'index', 'preload', needCheckFile, true, false)

  if (isFunction(preloadContextBridge)) preloadContextBridge = preloadContextBridge()

  if (!isPlainObject(preloadContextBridge)) preloadContextBridge = {}

  return preloadContextBridge
}

function getProtocolWakeupHandler(handler, needCheckFile = false) {
  if (!isBoolean(handler) && !isFunction(handler)) handler = void 0

  return getHandler(handler, 'protocol-wakeup-handler', 'main', needCheckFile)
}

function getSessionProtocolHandler(handler, needCheckFile = false) {
  if (!isBoolean(handler) && !isFunction(handler)) handler = void 0

  return getHandler(handler, 'session-protocol-handler', 'main', needCheckFile)
}

function protocolWakeup(browserWindow, deepLinkUrl, event, argv, workingDirectory, additionalData) {
  if (!(browserWindow instanceof BrowserWindow)) return false

  const protocolWakeupHandler = getProtocolWakeupHandler()

  if (!isFunction(protocolWakeupHandler)) return false

  const { webContents } = browserWindow

  const isLoading = webContents.isLoading()

  if (!isLoading) {
    return protocolWakeupHandler(browserWindow, deepLinkUrl, event, argv, workingDirectory, additionalData)
  }

  if (IS_DEBUG) electronLog.log('isLoading', isLoading)

  const oncedHandler = once(protocolWakeupHandler)

  webContents.once('dom-ready', e => {
    if (IS_DEBUG) electronLog.log('dom-ready', e)

    oncedHandler(browserWindow, deepLinkUrl, event, argv, workingDirectory, additionalData)
  })

  webContents.once('did-finish-load', e => {
    if (IS_DEBUG) electronLog.log('did-finish-load', e)

    oncedHandler(browserWindow, deepLinkUrl, event, argv, workingDirectory, additionalData)
  })
}

function handleProtocolWakeup(callback) {
  if (!isFunction(callback)) return false

  ipcRenderer.on(PROROCOL_WAKEUP_NOTIFICATION_EVENT, callback)

  return true
}

exports = module.exports = nodeUtils

exports.nodeUtils = nodeUtils

exports.IS_ELECTRON_DEVELOPMENT = IS_ELECTRON_DEVELOPMENT

exports.PROROCOL_WAKEUP_NOTIFICATION_EVENT = PROROCOL_WAKEUP_NOTIFICATION_EVENT

exports.appName = appName
exports.appVersion = appVersion

exports.appPath = appPath
exports.contentPath = contentPath
exports.resourcePath = resourcePath

exports.getPath = getPath

exports.getAppDataPath = getAppDataPath
exports.getUserDataPath = getUserDataPath
exports.getSessionDataPath = getSessionDataPath
exports.getAppPath = getAppPath
exports.getContentPath = getContentPath
exports.getResourcePath = getResourcePath

exports.generateUserAppDataPathByType = generateUserAppDataPathByType
exports.resolvePath = resolvePath
exports.joinPath = joinPath
exports.realPath = realPath
exports.realUserAppPath = realUserAppPath
exports.getAppConfig = getAppConfig
exports.updateAppConfig = updateAppConfig
exports.modifyAutoUpdateURL = modifyAutoUpdateURL
exports.switchAppCommandLine = switchAppCommandLine

exports.getHandler = getHandler
exports.getPreloadContextBridge = getPreloadContextBridge
exports.getProtocolWakeupHandler = getProtocolWakeupHandler
exports.getSessionProtocolHandler = getSessionProtocolHandler

exports.protocolWakeup = protocolWakeup
exports.handleProtocolWakeup = handleProtocolWakeup
