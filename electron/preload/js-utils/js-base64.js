const forEach = require('lodash/forEach')

const jsBase64 = require('js-base64')

const { btoa, atob, encode, decode, isValid, btoaPolyfill, atobPolyfill, extendBuiltins } = jsBase64

const stringPrototype = String.prototype
const extendMap = { btoa, atob, encode, decode, isValid, btoaPolyfill, atobPolyfill }

extendBuiltins()
extendStringPrototype()

function extendStringPrototype() {
  forEach(extendMap, (fun, key) => {
    if (stringPrototype[key]) return

    Object.defineProperty(stringPrototype, key, {
      writable: true,
      enumerable: false,
      configurable: true,
      value(...rest) {
        return fun(this, ...rest)
      }
    })
  })
}

exports = module.exports = jsBase64

exports.jsBase64 = jsBase64

exports.extendStringPrototype = extendStringPrototype
