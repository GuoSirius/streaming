const url = require('node:url')
const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const trim = require('lodash/trim')
const isString = require('lodash/isString')
const isFunction = require('lodash/isFunction')
const isObjectLike = require('lodash/isObjectLike')

const { dump } = require('js-yaml')

const { customElectronEnvironment } = require('../../package.json')

const { makeDirectorySync } = require('../vendors/node-vendors')

const slash = require('./slash')
const jsUtils = require('./js-utils')

const { logger, parseYAML } = jsUtils

const APP_CONFIG = customElectronEnvironment?.APP_CONFIG || process.env.APP_CONFIG
const BUILD_CONFIG = customElectronEnvironment?.BUILD_CONFIG || process.env.BUILD_CONFIG
const RELEASE_TYPE = customElectronEnvironment?.RELEASE_TYPE || process.env.RELEASE_TYPE

const IS_MAIN = typeof process === 'object' && process.type === 'browser'
const IS_RENDERER = typeof process === 'undefined' || process.type === 'renderer' || process.type === 'worker'

function getNodeModule(moduleName) {
  if (!moduleName || !isString(moduleName)) return null

  try {
    return require(`node:${moduleName}`)
  } catch (error) {
    try {
      return require(moduleName)
    } catch (error) {
      return null
    }
  }

  return null
}

function ensureDirSync(destPath, needSlash = false) {
  if (!destPath || !isString(destPath)) return false

  if (!gracefulFS.existsSync(destPath)) makeDirectorySync(destPath, { mode: 0o777, fs: gracefulFS })

  if (needSlash) destPath = slash(destPath)

  return destPath
}

function loadYAML(filename) {
  let content = ''

  if (fsExtra.existsSync(filename)) {
    const stats = fsExtra.statSync(filename)

    if (stats.isFile()) {
      content = fsExtra.readFileSync(filename, 'utf8')
    }
  }

  return parseYAML(content)
}

function updateYAML(filename, contentJSON = {}, log = logger.log) {
  if (!filename || !isString(filename)) return false

  const pathname = path.dirname(filename)

  if (pathname) ensureDirSync(pathname)

  let content = ''

  if (isString(contentJSON)) content = contentJSON
  else if (isObjectLike(contentJSON)) {
    try {
      content = dump(contentJSON, { skipInvalid: true, noRefs: false })
    } catch (error) {
      if (isFunction(log)) log(filename, error)

      return false
    }
  }

  fsExtra.writeFileSync(filename, content)

  return true
}

function getProjectPath(subPath = '', needValid = false) {
  if (!isString(subPath)) {
    subPath = ''

    if (needValid !== false) return subPath
  }

  subPath = trim(subPath)

  const filename = path.resolve(path.join(__dirname, `../../${subPath}`))

  if (needValid === true) ensureDirSync(filename)

  return filename
}

function getEntryPath(subPath = '', needValid = false) {
  if (!isString(subPath)) {
    subPath = ''

    if (needValid !== false) return subPath
  }

  subPath = trim(subPath)

  let filename = getProjectPath('electron/electron-builder', needValid)

  if (BUILD_CONFIG && isString(BUILD_CONFIG)) filename = path.resolve(path.join(filename, BUILD_CONFIG))

  filename = path.resolve(path.join(filename, subPath))

  if (needValid === true) ensureDirSync(filename)

  return filename
}

function getEntryAppPath(needValid = false) {
  return getEntryPath('app', needValid)
}

function getEntryExtendPath(needValid = false) {
  return getEntryPath('extend', needValid)
}

function getEntryResourcePath(needValid = false) {
  return getEntryPath('resources', needValid)
}

function getEntryInformation(filename = 'index.html', needHref = false) {
  if (!filename || !isString(filename)) filename = 'index.html'

  const projectPath = getProjectPath()
  const entryAppPath = getEntryAppPath()

  let realFilename = path.resolve(path.join(entryAppPath, filename))

  if (!fsExtra.existsSync(realFilename)) realFilename = path.resolve(path.join(projectPath, filename))

  if (fsExtra.existsSync(realFilename)) {
    const stats = fsExtra.statSync(realFilename)

    if (!stats.isFile()) realFilename = path.resolve(path.join(realFilename, 'index.html'))
  } else realFilename = path.resolve(path.join(projectPath, 'index.html'))

  const fileUrl = url.pathToFileURL(realFilename)
  const { href } = fileUrl

  if (needHref === true) return href
  else if (needHref === null) return realFilename

  const baseFilename = path.basename(realFilename)
  const relativeFilename = path.relative(projectPath, realFilename)

  const absolutePath = path.dirname(realFilename)
  const relativePath = path.dirname(relativeFilename)

  return {
    href,
    fileUrl,
    filename,
    realFilename,
    baseFilename,
    relativeFilename,
    absolutePath,
    relativePath,
    projectPath,
    entryAppPath
  }
}

exports = module.exports = jsUtils

exports.jsUtils = jsUtils

exports.APP_CONFIG = APP_CONFIG
exports.BUILD_CONFIG = BUILD_CONFIG
exports.RELEASE_TYPE = RELEASE_TYPE

exports.IS_MAIN = IS_MAIN
exports.IS_RENDERER = IS_RENDERER

exports.getNodeModule = getNodeModule
exports.ensureDirSync = ensureDirSync

exports.loadYAML = loadYAML
exports.updateYAML = updateYAML

exports.getProjectPath = getProjectPath
exports.getEntryPath = getEntryPath
exports.getEntryAppPath = getEntryAppPath
exports.getEntryExtendPath = getEntryExtendPath
exports.getEntryResourcePath = getEntryResourcePath
exports.getEntryInformation = getEntryInformation
