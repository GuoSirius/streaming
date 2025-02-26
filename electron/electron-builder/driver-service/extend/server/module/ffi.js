const { USE_KOFFI } = require('./constant')

let ffi = null

if (USE_KOFFI) ffi = require('./koffi')
else ffi = require('ffi-napi')

exports = module.exports = ffi

exports.ffi = ffi
