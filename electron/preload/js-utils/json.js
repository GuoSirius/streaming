const JSONBigInt = require('json-bigint')
const { parse, stringify } = require('flatted')

const { parse: parseBigInt, stringify: stringifyBigInt } = JSONBigInt

// 132005657976164646n
globalThis.JSONBigInt = JSONBigInt
globalThis.parseBigInt = globalThis.parseBigInt ?? parseBigInt
globalThis.stringifyBigInt = globalThis.stringifyBigInt ?? stringifyBigInt

function enhanceJSON() {
  // 序列化 循环引用 对象
  JSON.stringifyCycle = stringify

  // 反序列化 循环引用 对象
  JSON.parseCycle = parse

  // 序列化 循环引用、BigInt 对象
  JSON.stringifyBigInt = JSONBigInt.stringify

  // 反序列化 循环引用、BigInt 对象
  JSON.parseBigInt = JSONBigInt.parse

  // 去除对象中的 undefined 和 null
  JSON.parseNil = (val, replacer, hasBigInt = false, hasCycle = false) => {
    if (typeof replacer === 'boolean') {
      hasBigInt = replacer
      replacer = null
    }

    if (typeof replacer !== 'function') replacer = null

    let _parse = JSON.parse
    let _stringify = JSON.stringify

    if (hasBigInt && typeof JSON.parseBigInt === 'function' && typeof JSON.stringifyBigInt === 'function') {
      _parse = JSON.parseBigInt
      _stringify = JSON.stringifyBigInt
    } else if (hasCycle && typeof JSON.parseCycle === 'function' && typeof JSON.stringifyCycle === 'function') {
      _parse = JSON.parseCycle
      _stringify = JSON.stringifyCycle
    }

    val = typeof val === 'string' ? val : _stringify(val)

    try {
      // 解析顺序：从内到外，this 指向 当前属性 所对应的 对象（属性值）
      val = _parse(
        val,
        replacer ||
          ((k, v) => {
            // 值为 void 0 或者 null，并且尚未解析到最顶层，则删除该属性
            return v == null && k !== '' ? void 0 : v
          })
      )
    } catch (error) {
      // TODO 兼容 非 JSON 字符串
      const message = error.message

      // 20210407 兼容 IE 对 数组 的解析
      if (message && message.indexOf && ~message.indexOf('call')) {
        val = _parse(val)
      }
    }

    return val
  }

  const JSON3 = globalThis.JSON3
  if (typeof JSON3 === 'object' && typeof JSON3.noConflict === 'function') JSON3.noConflict()
}

// 内部自动调用增强实现^_^
enhanceJSON()
setTimeout(e => enhanceJSON(), 0)

exports = module.exports = enhanceJSON

exports.enhanceJSON = enhanceJSON
