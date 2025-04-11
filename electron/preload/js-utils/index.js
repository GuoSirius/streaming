require('./json')
require('./js-base64')

const logger = require('./logger')
const queryString = require('./query-string')

const jsUtils = { ...logger, ...queryString }

exports = module.exports = jsUtils

exports.jsUtils = jsUtils
