const url = require('node:url')
const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const merge = require('lodash/merge')
const isString = require('lodash/isString')
const isFunction = require('lodash/isFunction')
const isObjectLike = require('lodash/isObjectLike')

const { load, dump } = require('js-yaml')

const { makeDirectorySync } = require('../vendors/node-vendors')

const slash = require('./slash')

const APP_CONFIG = process.env.APP_CONFIG
const BUILD_CONFIG = process.env.BUILD_CONFIG
const RELEASE_TYPE = process.env.RELEASE_TYPE

const NONE_REGEXP = /^\s*(?:null|undefined)\s*$/i
const TRUTH_REGEXP = /^\s*(?:on|yes|true|1)\s*$/i
const FALSITY_REGEXP = /^\s*(?:off|no|false|0)\s*$/i

const IS_MAIN = process.type === 'browser'
const IS_RENDERER = process.type === 'renderer'

function ensureDirSync(destPath, needSlash = false) {
  if (!destPath || !isString(destPath)) return false

  if (!gracefulFS.existsSync(destPath)) makeDirectorySync(destPath, { mode: 0o777, fs: gracefulFS })

  if (needSlash) destPath = slash(destPath)

  return destPath
}

function loadYAML(filename, log = console.log) {
  let content = ''

  if (fsExtra.existsSync(filename)) {
    const stats = fsExtra.statSync(filename)

    if (stats.isFile()) {
      content = fsExtra.readFileSync(filename, 'utf8')
    }
  }

  try {
    const contentJSON = load(content, { json: true }) || {}

    return contentJSON
  } catch (error) {
    if (isFunction(log)) log(filename, error)
  }

  return {}
}

function updateYAML(filename, contentJSON = {}, log = console.log) {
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

function getEntryInformation(filename, needHref = false) {
  let realFilename = path.resolve(path.join(__dirname, `../../electron/electron-builder/${BUILD_CONFIG}/app/${filename}`))

  if (!fsExtra.existsSync(realFilename)) realFilename = path.resolve(path.join(__dirname, `../../${filename}`))

  if (!fsExtra.existsSync(realFilename)) realFilename = path.resolve(path.join(__dirname, '../../index.html'))

  const fileUrl = url.pathToFileURL(realFilename)
  const { href } = fileUrl

  if (needHref === true) return href
  else if (needHref === null) return realFilename

  return { href, fileUrl, filename, realFilename }
}

exports = module.exports = ensureDirSync

exports.ensureDirSync = ensureDirSync

exports.APP_CONFIG = APP_CONFIG
exports.BUILD_CONFIG = BUILD_CONFIG
exports.RELEASE_TYPE = RELEASE_TYPE

exports.NONE_REGEXP = NONE_REGEXP
exports.TRUTH_REGEXP = TRUTH_REGEXP
exports.FALSITY_REGEXP = FALSITY_REGEXP

exports.IS_MAIN = IS_MAIN
exports.IS_RENDERER = IS_RENDERER

exports.loadYAML = loadYAML
exports.updateYAML = updateYAML

exports.getEntryInformation = getEntryInformation
