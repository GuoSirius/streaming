const path = require('node:path')

const { app, session, protocol } = require('electron')

const merge = require('lodash/merge')
const trim = require('lodash/trim')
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
const { isWithProtocol, getProtocolHandler, getEntryInformation, stringifyQueryString } = require('../preload/electron-path')

let hasRegisterSchemesAsPrivileged = false

function handleSessionProtocol(options, useElectronServe = false) {
  if (useElectronServe !== true) {
    return registerSchemesAsPrivileged(options, useElectronServe)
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

function registerSchemesAsPrivileged(options = 'app', handler = null) {
  if (hasRegisterSchemesAsPrivileged) return null

  if (isNil(options)) options = []

  options = castArray(options)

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

      const protocolHandler = getProtocolHandler(handler)

      if (!isFunction(protocolHandler)) return null

      const filename = pathname || file
      const handlerInformation = { scheme, handler: protocolHandler, hostname, pathname, directory, partition }

      protocolHandler.handlerInformation = handlerInformation

      return handlerInformation
    })
    .filter(item => !!item)

  app.whenReady().then(() => {
    handlerInformationLists.forEach(item => {
      const { scheme, handler } = item

      protocol.handle(scheme, handler)
    })
  })

  hasRegisterSchemesAsPrivileged = true

  // This method can only be used before the ready event of the app module gets emitted and can be called only once.
  protocol.registerSchemesAsPrivileged(options)

  const firstItem = handlerInformationLists[0] || options[0]
  const { scheme, hostname = '-', pathname = 'index.html' } = firstItem

  function loadURL(browserWindow, queryString = {}) {
    queryString = stringifyQueryString(queryString, true)

    const url = `${scheme}://${hostname}/${pathname}${queryString}`

    return browserWindow.loadURL(url)
  }

  return loadURL
}

exports = module.exports = handleSessionProtocol

exports.handleSessionProtocol = handleSessionProtocol

exports.registerSchemesAsPrivileged = registerSchemesAsPrivileged
