const merge = require('lodash/merge')
const noop = require('lodash/noop')
const trim = require('lodash/trim')
const forEach = require('lodash/forEach')
const castArray = require('lodash/castArray')
const isString = require('lodash/isString')
const isInteger = require('lodash/isInteger')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isTypedArray = require('lodash/isTypedArray')
const isArrayBuffer = require('lodash/isArrayBuffer')
const isPlainObject = require('lodash/isPlainObject')

const electronLog = require('./log')
const exceptionMap = require('./exception')

function sendMessage(websocket, data = '') {
  if (!isFunction(websocket?.send)) return false

  if (
    !isString(data) &&
    !Buffer.isBuffer(data) &&
    (typeof Blob === typeof void 0 || !(data instanceof Blob)) &&
    !isTypedArray(data) &&
    !isArrayBuffer(data)
  ) {
    data = JSON.stringify(data)
  }

  websocket.send(data)

  return true
}

function getResponseAck(responseAck, needJSON = true) {
  if (!isFunction(responseAck)) return needJSON === null ? noop : null

  if (needJSON) {
    if (isFunction(responseAck.responseJson)) return responseAck.responseJson
    else return responseAck
  } else {
    if (isFunction(responseAck.responseAck)) return responseAck.responseAck
    else return responseAck
  }
}

function unifyResponseAck(method, responseAck, message, ...rest) {
  if (!isFunction(method)) {

    if (isFunction(responseAck)) responseAck({ code: exceptionMap.MODULE_METHOD_NOT_EXIST_CODE, message })

    return
  }

  try {
    method(responseAck, ...rest)
  } catch (error) {
    electronLog.log(error)
  }
}

function createResponseAck(data, callback) {
  if (isFunction(data)) callback = data

  if (!isPlainObject(data)) data = {}

  if (!isFunction(callback)) {
    if (isFunction(callback?.json)) callback = callback.json.bind(callback)
    else callback = noop
  }

  const { module, operation, params, uniqueId, model, version } = data

  function responseAck(result) {
    result = result == null ? {} : result

    if (!isPlainObject(result)) return callback(result)

    result = merge({
      code: exceptionMap.SUCCESS_CODE, // 标识 请求是否正常
      // message: exceptionMap.SUCCESS_MESSAGE, // 提示信息
      // errorCode: exceptionMap.SUCCESS_CODE, // 标识 业务是否正常
      data: {}
    }, result, { module, operation, params, uniqueId, model, version })

    const { code, message } = result

    const _message = message ?? exceptionMap[code] ?? ''

    result.message = _message

    return callback(result)
  }

  function responseJson(data, code, message) {
    let result = { data }

    if (isBoolean(code)) {
      if (code) code = exceptionMap.SUCCESS_CODE
      else code = exceptionMap.FAILURE_CODE
    } else if (isString(code)) {
      if (isPlainObject(message)) message = merge({ message: code }, message)
      else if (!isString(message)) message = code
    } else if (code === null) code = exceptionMap.UNKNOWN_CODE

    if (isInteger(code)) code = { code }
    else if (!isPlainObject(code)) code = void 0

    if (isString(message)) message = { message }
    else if (!isPlainObject(message)) message = void 0

    result = merge({}, code, message, result)

    return responseAck(result)
  }

  responseAck.json = responseJson
  responseJson.responseAck = responseAck
  responseAck.responseJson = responseJson

  return responseAck
}

function registerModuleService(router, moduleService, httpGETMethodLists = []) {
  if (!isFunction(router) || !isFunction(router.get) || !isFunction(router.post)) return false

  if (!isPlainObject(moduleService)) moduleService = {}

  httpGETMethodLists = castArray(httpGETMethodLists)
    .filter(item => !!item && isString(item))
    .map(item => trim(item))
    .filter(item => !!item)

  forEach(moduleService, (method, methodName) => {
    const isGetMethod = httpGETMethodLists.includes(methodName)

    const httpMethod = isGetMethod ? 'get' : 'post'

    const path = `/${methodName}`

    router[httpMethod](path, (request, response, next) => {
      const { path, baseUrl, originalUrl, headers, params, query, body } = request

      const module = trim(baseUrl, ' /')
      const parameter = isGetMethod ? query : body

      const responseAck = createResponseAck(null, response)

      // electronLog.log(httpMethod, path, baseUrl, originalUrl, headers, params, query, body)

      const message = `指定模块方法 ${module}@${methodName} 不存在！！！`

      unifyResponseAck(method, responseAck, message, parameter)
    })
  })
}

exports = module.exports = sendMessage

exports.sendMessage = sendMessage

exports.getResponseAck = getResponseAck
exports.unifyResponseAck = unifyResponseAck
exports.createResponseAck = createResponseAck
exports.registerModuleService = registerModuleService
