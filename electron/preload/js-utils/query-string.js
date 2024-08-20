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
const isObjectLike = require('lodash/isObjectLike')
const isPlainObject = require('lodash/isPlainObject')

const { load, dump } = require('js-yaml')
const { parse, stringify } = require('qs')

const NONE_REGEXP = /^\s*(?:null|undefined)\s*$/i
const TRUTH_REGEXP = /^\s*(?:on|yes|true|1)\s*$/i
const FALSITY_REGEXP = /^\s*(?:off|no|false|0)\s*$/i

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

function isWithProtocol(fileUrl) {
  return /^\s*(?:(https?|file|[a-z][0-9a-z_-]*]):)?\/\//i.test(fileUrl)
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

function stringifyQueryString(queryString = {}, isWithQuestionMark = false) {
  if (isObjectLike(queryString)) queryString = stringify(queryString, QS_STRINGIFY_OPTIONS)
  else if (!isString(queryString)) queryString = ''

  queryString = trim(queryString, ' ?')

  if (isWithQuestionMark && queryString) queryString = `?${queryString}`

  return queryString
}

function parseYAML(contentJSON = {}) {
  if (isObjectLike(contentJSON)) return contentJSON

  try {
    contentJSON = load(contentJSON, { json: true }) || {}
  } catch (error) {
    contentJSON = {}
  }

  if (!isObjectLike(contentJSON)) contentJSON = {}

  return contentJSON
}

function stringifyYAML(contentJSON = '') {
  if (isString(contentJSON)) return contentJSON

  try {
    contentJSON = dump(contentJSON, { skipInvalid: true, noRefs: false })
  } catch (error) {
    contentJSON = ''
  }

  return contentJSON
}

exports = module.exports = getLinkUrl

exports.getLinkUrl = getLinkUrl

exports.jsYamlLoad = load
exports.jsYamlDump = dump

exports.qsParse = parse
exports.qsStringify = stringify

exports.NONE_REGEXP = NONE_REGEXP
exports.TRUTH_REGEXP = TRUTH_REGEXP
exports.FALSITY_REGEXP = FALSITY_REGEXP

exports.QS_PARSE_OPTIONS = QS_PARSE_OPTIONS
exports.QS_STRINGIFY_OPTIONS = QS_STRINGIFY_OPTIONS

exports.isWithProtocol = isWithProtocol
exports.parseQueryString = parseQueryString
exports.stringifyQueryString = stringifyQueryString

exports.parseYAML = parseYAML
exports.stringifyYAML = stringifyYAML
