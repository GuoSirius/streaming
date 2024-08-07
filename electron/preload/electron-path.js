const path = require('node:path')

const electron = require('electron')

const merge = require('lodash/merge')
const isString = require('lodash/isString')
const isObjectLike = require('lodash/isObjectLike')

const slash = require('./slash')
const nodeUtils = require('./node-utils')
const electronLog = require('./electron-log')

const { ipcRenderer } = electron
const { APP_CONFIG, BUILD_CONFIG, TRUTH_REGEXP, loadYAML, updateYAML, ensureDirSync } = nodeUtils

let remote = null
let app = electron.app

try {
  remote = require('@electron/remote')
  app = remote?.app || app
} catch {
  // TODO 正运行在主进程
  remote = null
}

const appName = app.getName()
const appVersion = app.getVersion()

const appDataPath = getAppDataPath()
const userDataPath = getUserDataPath()

const contentPath = path.dirname(app.getPath('exe'))
const resourcePath = path.join(contentPath, 'resources')
const appPath = path.join(resourcePath, 'app.asar')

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

function getAppConfig() {
  const DEFAULT_CONFIG_FILENAME = 'global-config'
  const DEFAULT_CONFIG_YAML = `${DEFAULT_CONFIG_FILENAME}.yaml`

  const resourceConfigFilename = realPath(DEFAULT_CONFIG_YAML)
  const userDataConfigFilename = realUserAppPath(DEFAULT_CONFIG_YAML)
  const globalConfigFilename = path.resolve(path.join(__dirname, `../config/${DEFAULT_CONFIG_YAML}`))
  const mineConfigFilename = path.resolve(path.join(__dirname, '../config/_mine.yaml'))

  let buildConfigFilename = BUILD_CONFIG || DEFAULT_CONFIG_FILENAME
  buildConfigFilename = path.resolve(path.join(__dirname, `../config/${buildConfigFilename}.yaml`))

  let appConfigFilename = APP_CONFIG || DEFAULT_CONFIG_FILENAME
  appConfigFilename = path.resolve(path.join(__dirname, `../config/${appConfigFilename}.yaml`))

  const resourceConfig = loadYAML(resourceConfigFilename, electronLog.error)
  const userDataConfig = loadYAML(userDataConfigFilename, electronLog.error)
  const mineConfig = loadYAML(mineConfigFilename, electronLog.error)
  const buildConfig = loadYAML(buildConfigFilename, electronLog.error)
  const appConfig = loadYAML(appConfigFilename, electronLog.error)
  const globalConfig = loadYAML(globalConfigFilename, electronLog.error)

  const applicationConfig = merge({}, globalConfig, appConfig, buildConfig, mineConfig, userDataConfig, resourceConfig)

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

exports = module.exports = nodeUtils

exports.nodeUtils = nodeUtils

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

