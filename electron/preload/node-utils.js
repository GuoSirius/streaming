const url = require('node:url')
const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const merge = require('lodash/merge')
const trim = require('lodash/trim')
const has = require('lodash/has')
const mapKeys = require('lodash/mapKeys')
const mapValues = require('lodash/mapValues')
const camelCase = require('lodash/camelCase')
const startsWith = require('lodash/startsWith')
const isNil = require('lodash/isNil')
const isArray = require('lodash/isArray')
const isRegExp = require('lodash/isRegExp')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isObjectLike = require('lodash/isObjectLike')
const isPlainObject = require('lodash/isPlainObject')

const { load, dump } = require('js-yaml')
const { parse, stringify } = require('qs')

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

const QS_PARSE_OPTIONS = {
  depth: 5,
  arrayLimit: 100,
  parameterLimit: 1000,
  // delimiter: /[;,]/,
  comma: true,
  allowDots: true,
  allowSparse: true,
  plainObject: true,
  parseArrays: true,
  allowPrototypes: false,
  ignoreQueryPrefix: true,
  strictNullHandling: false,
  interpretNumericEntities: true
}

const QS_STRINGIFY_OPTIONS = {
  encode: true,
  indices: true,
  // delimiter: /[;,]/,
  // arrayFormat: 'indices',
  allowDots: true,
  skipNulls: true,
  addQueryPrefix: false,
  encodeValuesOnly: false,
  strictNullHandling: false
}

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

function isWithProtocol(fileUrl) {
  return /^\s*(?:(https?|file|[a-z][0-9a-z_-]*]):)?\/\//i.test(fileUrl)
}

function stringifyQueryString(queryString = {}, isWithQuestionMark = false) {
  if (isObjectLike(queryString)) queryString = stringify(queryString, QS_STRINGIFY_OPTIONS)
  else if (!isString(queryString)) queryString = ''

  queryString = trim(queryString, ' ?')

  if (isWithQuestionMark && queryString) queryString = `?${queryString}`

  return queryString
}

function parseQueryString(queryString = {}, needMapKey = null, strictNullHandling = false) {
  if (isBoolean(strictNullHandling)) strictNullHandling = { strictNullHandling }
  else if (isRegExp(strictNullHandling)) strictNullHandling = { delimiter: strictNullHandling }
  else if (!isPlainObject(strictNullHandling)) strictNullHandling = { strictNullHandling: !!strictNullHandling }

  if (isPlainObject(needMapKey)) {
    strictNullHandling = merge(strictNullHandling, needMapKey)
    needMapKey = null
  } else if (isRegExp(needMapKey)) {
    strictNullHandling = merge(strictNullHandling, { delimiter: needMapKey })
    needMapKey = null
  }

  if (isNil(queryString) || isBoolean(queryString)) {
    needMapKey = queryString
    queryString = {}
  }

  if (!isNil(needMapKey) && !isBoolean(needMapKey)) needMapKey = !!needMapKey

  const qsParseOptions = merge({}, QS_PARSE_OPTIONS, strictNullHandling)

  const doubleQueryString = {}

  function keyHandler(item, key, map) {
    if (needMapKey) return camelCase(key)

    if (/^\w+$|[A-Z]{2,}/.test(key)) {
      if (item !== void 0) doubleQueryString[key] = item

      if (startsWith(key, '_')) return key
    }

    let realKey = camelCase(key)

    realKey = has(map, realKey) ? key : realKey

    return realKey
  }

  function valueHandler(map) {
    if (isArray(map)) {
      map.forEach((item, index) => {
        map[index] = valueHandler(item)
      })
    } else if (isPlainObject(map)) {
      map = mapValues(map, item => valueHandler(item))

      map = mapKeys(map, (item, key) => keyHandler(item, key, map))
    }

    return map
  }

  queryString = isArray(queryString) ? queryString : parse(queryString, qsParseOptions)

  if (needMapKey !== false) queryString = valueHandler(queryString)

  queryString = merge(isArray(queryString) ? [] : {}, queryString, doubleQueryString)

  return queryString
}

function getLinkUrl(linkUrl, params = {}, needEncode = true) {
  if (isNil(params) || isBoolean(params)) {
    needEncode = params
    params = {}
  }

  if (isBoolean(needEncode)) needEncode = { encode: needEncode }
  else if (isNil(needEncode)) needEncode = { encodeValuesOnly: true }
  else if (!isPlainObject(needEncode)) needEncode = {}

  if (!isString(linkUrl)) linkUrl = ''

  // TODO 为了尽量保持原始访问地址，可以考虑屏蔽 trim 处理
  linkUrl = trim(linkUrl)
  params = parse(params, QS_PARSE_OPTIONS)
  needEncode = merge({}, QS_STRINGIFY_OPTIONS, needEncode)

  const [url, hash = ''] = linkUrl.split('#')
  const [link, search = ''] = url.split('?')

  let linkParams = parse(search, QS_PARSE_OPTIONS)

  linkParams = merge({}, linkParams, params)

  linkParams = stringify(linkParams, needEncode)
  linkParams = linkParams ? `?${linkParams}` : ''

  const _hash = hash ? `#${hash}` : ''

  linkUrl = `${link}${linkParams}${_hash}`
  // linkUrl = trim(linkUrl, '?&# ')

  return linkUrl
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

exports.QS_PARSE_OPTIONS = QS_PARSE_OPTIONS
exports.QS_STRINGIFY_OPTIONS = QS_STRINGIFY_OPTIONS

exports.loadYAML = loadYAML
exports.updateYAML = updateYAML

exports.isWithProtocol = isWithProtocol
exports.stringifyQueryString = stringifyQueryString
exports.parseQueryString = parseQueryString
exports.getLinkUrl = getLinkUrl

exports.getProjectPath = getProjectPath
exports.getEntryPath = getEntryPath
exports.getEntryAppPath = getEntryAppPath
exports.getEntryExtendPath = getEntryExtendPath
exports.getEntryResourcePath = getEntryResourcePath
exports.getEntryInformation = getEntryInformation
