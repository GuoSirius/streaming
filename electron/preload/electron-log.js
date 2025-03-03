const path = require('node:path')

const merge = require('lodash/merge')
const trim = require('lodash/trim')
const isEmpty = require('lodash/isEmpty')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

const dayjs= require('dayjs')

const IS_MAIN = typeof process === 'object' && process.type === 'browser'
const IS_RENDERER = typeof process === 'undefined' || process.type === 'renderer' || process.type === 'worker'

let electronLog = null

if (IS_RENDERER) electronLog = require('electron-log/renderer')
else {
  if (IS_MAIN) electronLog = require('electron-log/main')
  else electronLog = require('electron-log/node')

  // updateElectronLogTransport(electronLog)
  electronLog.transports.file.level = 'info'
  electronLog.transports.file.resolvePathFn = resolveElectronLogPath

  if (IS_MAIN) electronLog.initialize({ spyRendererConsole: false })
}

const { Logger, errorHandler } = electronLog

errorHandler.startCatching()

function resolveElectronLogPath(pathVariables, logInformation, filename = '') {
  const { IS_ELECTRON_DEVELOPMENT } = require('./electron-path')

  const { fileName, libraryDefaultDir } = pathVariables

  const subPath = IS_ELECTRON_DEVELOPMENT ? 'development-mode' : dayjs().format('YYYY-MM-DD')

  if (filename && isString(filename)) {
    filename = trim(filename)

    if (filename) filename = /\.log\s*$/i.test(filename) ? fileName : `${filename}.log`
    else filename = fileName
  } else filename = fileName

  return path.join(libraryDefaultDir, subPath, filename)
}

function updateElectronLogTransport(electronLogInstance, transportOptions = true) {
  let transports = null

  if (electronLogInstance instanceof Logger) transports = electronLogInstance.transports
  else if (isPlainObject(electronLogInstance)) {
    transports = electronLogInstance
    electronLogInstance = null
  }

  if (isEmpty(transports) || !isPlainObject(transports)) return false

  if (isBoolean(transportOptions)) transportOptions = { level: transportOptions }
  else if (isString(transportOptions)) transportOptions = { filename: transportOptions }
  else if (!isPlainObject(transportOptions)) transportOptions = {}

  const { type = 'file', level = 'info', filename, ...restOptions } = transportOptions

  const transport = transports[type]

  if (!isFunction(transport)) return false

  transport.level = level === true ? 'info' : level

  if (isString(filename)) {
    transport.resolvePathFn = function (...rest) {
      return resolveElectronLogPath(...rest, filename)
    }
  } else transport.resolvePathFn = resolveElectronLogPath

  merge(transport, restOptions)

  return true
}

function createElectronLogInstance(logOptions, transportOptions = true) {
  if (isString(logOptions)) logOptions = { logId: logOptions }
  else if (isArray(logOptions)) logOptions = { levels: logOptions }
  else if (!isPlainObject(logOptions)) logOptions = {}

  const electronLogInstance = electronLog.create(logOptions)

  updateElectronLogTransport(electronLogInstance, transportOptions)

  return electronLogInstance
}

exports = module.exports = electronLog

exports.electronLog = electronLog

exports.IS_MAIN = IS_MAIN
exports.IS_RENDERER = IS_RENDERER

exports.Logger = Logger
exports.ElectronLogger = Logger

exports.resolveElectronLogPath = resolveElectronLogPath
exports.updateElectronLogTransport = updateElectronLogTransport

exports.createElectronLogInstance = createElectronLogInstance
