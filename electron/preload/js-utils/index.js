require('./json')
require('./js-base64')

const messageTip = require('./message-tip')
const queryString = require('./query-string')

const jsUtils = { ...messageTip, ...queryString }

exports = module.exports = jsUtils

exports.jsUtils = jsUtils
