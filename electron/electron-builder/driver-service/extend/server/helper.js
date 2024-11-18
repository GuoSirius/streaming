const isString = require('lodash/isString')
const isFunction = require('lodash/isFunction')
const isTypedArray = require('lodash/isTypedArray')
const isArrayBuffer = require('lodash/isArrayBuffer')

function sendMessage(websocket, data = '') {
  if (!isFunction(websocket?.send)) return false

  if (!isString(data) && !(data instanceof Buffer) && !isTypedArray(data) && !isArrayBuffer(data)) data = JSON.stringify(data)

  websocket.send(data)

  return true
}

exports = module.exports = sendMessage

exports.sendMessage = sendMessage
