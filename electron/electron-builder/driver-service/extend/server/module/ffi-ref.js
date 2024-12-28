const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')

const iconv = require('iconv-lite')

// https://tootallnate.github.io/ref/
// https://github.com/node-ffi/node-ffi/wiki/Node-FFI-Tutorial
const ref = require('ref-napi')
const ffi = require('ffi-napi')

const ArrayType = require('ref-array-di')(ref)

const CharArray = ArrayType('char')
const UCharArray = ArrayType('uchar')

const GENERAL_PATH_LENGTH = 2**12 // 4096
const MAXIMUM_PATH_LENGTH = 2**15 // 32768
const GENERAL_MEMORY_SIZE = 2**8 // 256
const DEFAULT_MEMORY_SIZE = 2**16 // 65536

// GB2312 -> GBK -> GB18030 -> utf8
function decodeByChinese(buffer, isLatestChinese = true) {
  if (!isString(buffer) && !Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer)

  let codec = 'GB18030'

  if (isLatestChinese == null) codec = 'GBK'
  else if (!isLatestChinese) codec = 'GB2312'
  else if (/^\s*utf\s*-?\s*8\s*$/i.test(isLatestChinese)) codec = 'utf8'
  else if (iconv.encodingExists(isLatestChinese)) codec = isLatestChinese

  const content = iconv.decode(buffer, codec)

  return content
}

function readCString(buffer, size, offset = 0) {
  if (isBoolean(size)) size = void 0

  if (isBoolean(offset)) offset = 0

  buffer = reinterpret(buffer, size, offset, false)

  return ref.readCString(buffer, 0)
}

function reinterpret(buffer, size, offset = 0, needDecode = true) {
  if (!isString(buffer) && !Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer)

  if (isBoolean(offset)) {
    needDecode = offset
    offset = 0
  } else if (isBoolean(size)) {
    needDecode = size
    size = void 0
  }

  if (size == null) size = void 0
  else size = Math.max(Number.parseInt(size, 10) || 0, 0)

  offset = Number.parseInt(offset, 10) || 0

  buffer = ref.reinterpret(buffer, size, offset)

  if (!needDecode) return buffer

  return decodeByChinese(buffer)
}

function readCStringByChinese(buffer, count = 1, offset = 0, charset = void 0) {
  if (charset === void 0) {
    if (offset === null || isString(offset) || isBoolean(offset)) charset = offset
    else if (count === null || isString(count) || isBoolean(count)) charset = count
  }

  if (isBoolean(count)) count = 1

  if (isBoolean(offset)) offset = 0

  buffer = reinterpretUntilZeros(buffer, count, offset, false)

  return decodeByChinese(buffer, charset)
}

function reinterpretUntilZeros(buffer, count = 1, offset = 0, needDecode = true) {
  if (!isString(buffer) && !Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer)

  if (isBoolean(offset)) {
    needDecode = offset
    offset = 0
  } else if (isBoolean(count)) {
    needDecode = count
    count = 1
  }

  if (count == null) count = 1
  else count = Math.max(Number.parseInt(count, 10) || 0, 0)

  offset = Number.parseInt(offset, 10) || 0

  buffer = ref.reinterpretUntilZeros(buffer, count, offset)

  if (!needDecode) return buffer

  return decodeByChinese(buffer)
}

exports = module.exports = decodeByChinese

exports.decodeByChinese = decodeByChinese

exports.CharArray = CharArray
exports.UCharArray = UCharArray

exports.GENERAL_PATH_LENGTH = GENERAL_PATH_LENGTH
exports.MAXIMUM_PATH_LENGTH = MAXIMUM_PATH_LENGTH
exports.GENERAL_MEMORY_SIZE = GENERAL_MEMORY_SIZE
exports.DEFAULT_MEMORY_SIZE = DEFAULT_MEMORY_SIZE

exports.readCString = readCString
exports.reinterpret = reinterpret
exports.readCStringByChinese = readCStringByChinese
exports.reinterpretUntilZeros = reinterpretUntilZeros
