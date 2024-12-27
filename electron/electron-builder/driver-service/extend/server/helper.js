const merge = require('lodash/merge')
const noop = require('lodash/noop')
const isString = require('lodash/isString')
const isInteger = require('lodash/isInteger')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isTypedArray = require('lodash/isTypedArray')
const isArrayBuffer = require('lodash/isArrayBuffer')
const isPlainObject = require('lodash/isPlainObject')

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

function createResponseAck(data, callback) {
  if (!isPlainObject(data)) data = {}

  if (!isFunction(callback)) {
    if (isFunction(callback?.json)) callback = response.json.bind(response)
    else callback = noop
  }

  const { module, operation, params, uniqueId, model, version } = data

  function responseAck(result) {
    result = result == null ? {} : result

    if (!isPlainObject(result)) return callback(result)

    result = merge({
      code: exceptionMap.SUCCESS_CODE,
      // message: exceptionMap.SUCCESS_MESSAGE,
      // errorCode: exceptionMap.SUCCESS_CODE,
      data: {}
    }, result, { module, operation, params, uniqueId, model, version })

    const { code, message } = result

    const _message = message ?? exceptionMap[code] ?? ''

    result.message = _message

    return callback(result)
  }

  responseAck.json = function(data, code, message) {
    let result = { data }

    if (isBoolean(code)) {
      if (code) code = exceptionMap.SUCCESS_CODE
      else code = exceptionMap.FAILURE_CODE
    } else if (isString(code)) {
      if (isPlainObject(message)) message = merge({ message: code }, message)
      else if (!isString(message)) message = code
    }

    if (isInteger(code)) code = { code }
    else if (!isPlainObject(code)) code = void 0

    if (isString(message)) message = { message }
    else if (!isPlainObject(message)) message = void 0

    result = merge({}, code, message, result)

    return responseAck(result)
  }

  return responseAck
}

exports = module.exports = sendMessage

exports.sendMessage = sendMessage

exports.createResponseAck = createResponseAck
