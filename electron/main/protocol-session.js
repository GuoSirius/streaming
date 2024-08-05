const path = require('node:path')

const merge = require('lodash/merge')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isPlainObject = require('lodash/isPlainObject')

const { electronServe } = require('../vendors/main-vendors')

function handleProtocolSession(options) {
  if (isString(options)) options = { scheme: options }
  else if (isBoolean(options)) options = { isCorsEnabled: options }
  else if (!isPlainObject(options)) options = {}

  options = merge({
    // partition: name,
    // scheme: name,
    hostname: '-',
    file: 'index.html',
    directory: './',
    isCorsEnabled: true
  }, options)

  const loadURL = electronServe(options)

  return loadURL
}

exports = module.exports = handleProtocolSession

exports.handleProtocolSession = handleProtocolSession
