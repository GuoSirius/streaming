const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const electron = require('electron')

const merge = require('lodash/merge')
const isEmpty = require('lodash/isEmpty')
const isString = require('lodash/isString')

const { load, dump } = require('js-yaml')

const { makeDirectorySync } = require('../vendors/vendors')

const slash = require('./slash')
const electronLog = require('./electron-log')

const { ipcRenderer } = electron

let remote = null
let app = electron.app

try {
  remote = require('@electron/remote')
  app = remote?.app || app
} catch {
  // TODO 正运行在主进程
  remote = null
}

const NONE_REGEXP = /^\s*(?:null|undefined)\s*$/i
const TRUTH_REGEXP = /^\s*(?:on|yes|true|1)\s*$/i
const FALSITY_REGEXP = /^\s*(?:off|no|false|0)\s*$/i

const IS_MAIN = process.type === 'browser'
const IS_RENDERER = process.type === 'renderer'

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

function ensureDirSync(destPath = userDataPath, needSlash = false) {
  if (!gracefulFS.existsSync(destPath)) makeDirectorySync(destPath, { mode: 0o777, fs: gracefulFS })

  if (needSlash) destPath = slash(destPath)

  return destPath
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

function loadYAML(filename) {
  let content = ''

  if (fsExtra.existsSync(filename)) {
    const stats = fsExtra.statSync(filename)

    if (stats.isFile()) {
      content = fsExtra.readFileSync(filename).toString()
    }
  }

  try {
    const contentJSON = load(content, { json: true }) || {}

    return contentJSON
  } catch (error) {
    electronLog.error(filename, error)
  }

  return {}
}

function getAppConfig() {
  const DEFAULT_CONFIG_FILENAME = 'global-config'
  const DEFAULT_CONFIG_YAML = `${DEFAULT_CONFIG_FILENAME}.yaml`

  const resourceConfigFilename = realPath(DEFAULT_CONFIG_YAML)
  const userDataConfigFilename = realUserAppPath(DEFAULT_CONFIG_YAML)
  const globalConfigFilename = path.resolve(path.join(__dirname, `../config/${DEFAULT_CONFIG_YAML}`))

  let appConfigFilename = process.env.APP_CONFIG || DEFAULT_CONFIG_FILENAME
  appConfigFilename = path.resolve(path.join(__dirname, `../config/${appConfigFilename}.yaml`))

  const resourceConfig = loadYAML(resourceConfigFilename)
  const userDataConfig = loadYAML(userDataConfigFilename)
  const appConfig = loadYAML(appConfigFilename)
  const globalConfig = loadYAML(globalConfigFilename)

  const applicationConfig = merge({}, globalConfig, appConfig, userDataConfig, resourceConfig)

  return applicationConfig
}

function modifyAutoUpdateURL(electronUpdateUrl) {
  if (!electronUpdateUrl || !isString(electronUpdateUrl)) return false

  electronUpdateUrl = electronUpdateUrl.replace(/\/(?:[^./]+\.\w+)?$/, '')

  if (!electronUpdateUrl) return false

  const appUpdateYMLFilename = realPath('app-update.yml')

  let content = ''

  try {
    const contentJSON = loadYAML(appUpdateYMLFilename)

    if (isEmpty(contentJSON)) return false

    contentJSON.url = electronUpdateUrl

    content = dump(contentJSON, { skipInvalid: true, noRefs: false })
  } catch (error) {
    electronLog.error(appUpdateYMLFilename, error)

    return false
  }

  fsExtra.writeFileSync(appUpdateYMLFilename, content)

  return true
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

exports = module.exports = getPath

exports.getPath = getPath

exports.NONE_REGEXP = NONE_REGEXP
exports.TRUTH_REGEXP = TRUTH_REGEXP
exports.FALSITY_REGEXP = FALSITY_REGEXP

exports.IS_MAIN = IS_MAIN
exports.IS_RENDERER = IS_RENDERER

exports.appName = appName
exports.appVersion = appVersion

exports.appPath = appPath
exports.contentPath = contentPath
exports.resourcePath = resourcePath

exports.getAppDataPath = getAppDataPath
exports.getUserDataPath = getUserDataPath
exports.getSessionDataPath = getSessionDataPath

exports.getAppPath = getAppPath
exports.getContentPath = getContentPath
exports.getResourcePath = getResourcePath

exports.ensureDirSync = ensureDirSync
exports.generateUserAppDataPathByType = generateUserAppDataPathByType
exports.resolvePath = resolvePath
exports.joinPath = joinPath
exports.realPath = realPath
exports.realUserAppPath = realUserAppPath
exports.loadYAML = loadYAML
exports.getAppConfig = getAppConfig
exports.modifyAutoUpdateURL = modifyAutoUpdateURL
exports.switchAppCommandLine = switchAppCommandLine

