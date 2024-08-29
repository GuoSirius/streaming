const path = require('node:path')

const { app, session, protocol } = require('electron')

const merge = require('lodash/merge')
const trim = require('lodash/trim')
const omit = require('lodash/omit')
const uniqBy = require('lodash/uniqBy')
const castArray = require('lodash/castArray')
const isNil = require('lodash/isNil')
const isEmpty = require('lodash/isEmpty')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

const { electronServe } = require('../vendors/main-vendors')
const { getLinkUrl, getProjectPath, isWithProtocol, getEntryInformation, getSessionProtocolHandler } = require('../preload/electron-path')

const HANDLER_INFORMATION_KEY = 'handler-information'

let hasRegisterSchemesAsPrivileged = false

function handleSessionProtocol(options, useElectronServe = false, allowedSecureProtocolLists = []) {
  if (isArray(useElectronServe)) {
    allowedSecureProtocolLists = useElectronServe
    useElectronServe = false
  }

  if (isNil(options) || useElectronServe !== true) {
    return registerSchemesAsPrivileged(options, useElectronServe, allowedSecureProtocolLists)
  }

  if (isString(options)) options = { scheme: options }
  else if (isBoolean(options)) options = { isCorsEnabled: options }
  else if (!isPlainObject(options)) options = {}

  options = merge({
    // partition: name,
    // scheme: name,
    hostname: '-',
    file: 'index.html',
    // directory: '.',
    isCorsEnabled: true
  }, options)

  const { file, directory } = options

  if (!directory || !isString(directory)) {
    if (isWithProtocol(file)) options.directory = '.'
    else {
      const { baseFilename, relativePath } = getEntryInformation(file)

      options.file = baseFilename
      options.directory = relativePath || '.'
    }
  }

  const loadURL = electronServe(options)

  return loadURL
}

function registerSchemesAsPrivileged(options = 'app', handler = null, allowedSecureProtocolLists = []) {
  if (hasRegisterSchemesAsPrivileged) return null

  let handlerMap = {}

  if (isArray(handler)) {
    allowedSecureProtocolLists = handler
    handler = null
  } else if (isPlainObject(handler)) {
    handlerMap = handler
    handler = null
  }

  if (allowedSecureProtocolLists === true) allowedSecureProtocolLists = ['http']
  else if (isNil(allowedSecureProtocolLists) || allowedSecureProtocolLists === false) allowedSecureProtocolLists = []
  else allowedSecureProtocolLists = castArray(allowedSecureProtocolLists)

  if (isNil(options)) options = []

  options = castArray(options)
  options = options.concat(allowedSecureProtocolLists)

  options = options.map(item => {
    if (isString(item)) item = { scheme: item }
    else if (isBoolean(item)) item = { bypassCSP: item }
    else if (isFunction(item)) item = { handler: item }
    else if (!isPlainObject(item)) item = {}

    return merge({
      handler,
      scheme: 'app',
      hostname: '-',
      pathname: 'index.html',
      // directory: '.'
      privileges: {
        secure: true,
        stream: true,
        standard: true,
        codeCache: true, // only works when standard is also set to true
        bypassCSP: true,
        corsEnabled: true,
        supportFetchAPI: true,
        allowServiceWorkers: true
      }
    }, item)
  })

  options = options
    .map(item => {
      const { scheme } = item

      if (!isString(scheme)) return null

      const validScheme = trim(scheme, ' :/\\')

      if (!validScheme) return null

      item.scheme = validScheme

      return item
    })
    .filter(item => !!item)

  if (isEmpty(options)) return null

  options = uniqBy(options, 'scheme')

  const handlerInformationLists = options
    .map(item => {
      const { file, scheme, handler, hostname, pathname, directory, partition } = item

      delete item.file
      delete item.handler
      delete item.hostname
      delete item.pathname
      delete item.directory
      delete item.partition

      if (/^(https?|file)$/i.test(scheme)) return null

      let sessionProtocolHandler = handlerMap[scheme] ?? handler

      sessionProtocolHandler = getSessionProtocolHandler(sessionProtocolHandler)

      if (!isFunction(sessionProtocolHandler)) return null

      let _hostname = isString(hostname) ? hostname : '-'
      let _pathname = isString(file) ? file || pathname : pathname
      let _directory = isString(directory) ? directory : ''
      let _partition = isString(partition) ? partition : ''

      _hostname = trim(_hostname, ' /\\') || '-'

      _pathname = isString(_pathname) ? _pathname : ''
      _pathname = trim(_pathname) || 'index.html'

      _directory = trim(_directory) || void 0
      _partition = trim(_partition) || void 0

      if (!_directory || !isString(_directory)) {
        if (isWithProtocol(_pathname)) _directory = '.'
        else {
          const { baseFilename, relativePath } = getEntryInformation(_pathname)

          _pathname = baseFilename
          _directory = relativePath || '.'
        }
      }

      const sessionInstance = null // _partition ? session.fromPartition(_partition) : session.defaultSession

      const handlerInformation = {
        scheme,
        handler: sessionProtocolHandler,
        hostname: _hostname,
        pathname: _pathname,
        directory: _directory,
        partition: _partition,
        sessionInstance
      }

      sessionProtocolHandler[HANDLER_INFORMATION_KEY] = omit(handlerInformation, 'handler')

      return handlerInformation
    })
    .filter(item => !!item)

  app.whenReady().then(() => {
    handlerInformationLists.forEach(item => {
      const { scheme, handler, partition } = item

      const sessionInstance = partition ? session.fromPartition(partition) : session.defaultSession

      item.sessionInstance = sessionInstance

      // protocol.handle(scheme, handler)
      sessionInstance.protocol.handle(scheme, handler)
    })
  })

  hasRegisterSchemesAsPrivileged = true

  // This method can only be used before the ready event of the app module gets emitted and can be called only once.
  protocol.registerSchemesAsPrivileged(options)

  const firstItem = handlerInformationLists[0] || options[0]
  const { scheme, hostname = '-', pathname = 'index.html' } = firstItem

  function loadURL(browserWindow, queryString = {}) {
    let url = pathname

    if (!isWithProtocol(url)) {
      const _pathname = /^[/\\]/.test(pathname) ? pathname : `/${pathname}`

      url = `${scheme}://${hostname}${_pathname}`
    }

    url = getLinkUrl(url, queryString)

    return browserWindow.loadURL(url)
  }

  loadURL[HANDLER_INFORMATION_KEY] = firstItem

  return loadURL
}

function getSessionProtocolHandlerInformation(sessionProtocolHandler, needRealHandlerInformation = false) {
  if (isPlainObject(sessionProtocolHandler)) sessionProtocolHandler[HANDLER_INFORMATION_KEY] = sessionProtocolHandler

  let handlerInformation = sessionProtocolHandler?.[HANDLER_INFORMATION_KEY]

  if (!isPlainObject(handlerInformation)) handlerInformation = {}

  delete handlerInformation[HANDLER_INFORMATION_KEY]

  if (needRealHandlerInformation && isEmpty(handlerInformation)) {
    handlerInformation = { hostname: '-', pathname: 'index.html', directory: '.' }
  }

  let { file, hostname, pathname, directory, partition } = handlerInformation

  hostname = isString(hostname) ? hostname : '-'
  hostname = trim(hostname, ' /\\') || '-'

  pathname = isString(file) ? file || pathname : pathname
  pathname = isString(pathname) ? pathname : ''
  pathname = trim(pathname) || 'index.html'

  directory = isString(directory) ? directory : ''
  directory = trim(directory) || void 0

  partition = isString(partition) ? partition : ''
  partition = trim(partition) || void 0

  if (!directory || !isString(directory)) {
    if (isWithProtocol(pathname)) directory = '.'
    else {
      const { baseFilename, relativePath } = getEntryInformation(pathname)

      pathname = baseFilename
      directory = relativePath || '.'
    }
  }

  const sessionInstance = partition ? session.fromPartition(partition) : session.defaultSession

  handlerInformation.hostname = hostname
  handlerInformation.pathname = pathname
  handlerInformation.directory = directory
  handlerInformation.partition = partition
  handlerInformation.sessionInstance = sessionInstance

  return handlerInformation
}

exports = module.exports = handleSessionProtocol

exports.handleSessionProtocol = handleSessionProtocol

exports.HANDLER_INFORMATION_KEY = HANDLER_INFORMATION_KEY

exports.registerSchemesAsPrivileged = registerSchemesAsPrivileged
exports.getSessionProtocolHandlerInformation = getSessionProtocolHandlerInformation
