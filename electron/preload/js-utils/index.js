require('./json')
require('./js-base64')

const queryString = require('./query-string')

const jsUtils = { ...queryString }

exports = module.exports = jsUtils

exports.jsUtils = jsUtils
