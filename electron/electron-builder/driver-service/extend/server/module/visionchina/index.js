const { USE_KOFFI } = require('../constant')

const router = require('./route')

let service = null

if (USE_KOFFI) service = require('./koffi-service')
else service = require('./service')

exports = module.exports = { router, service }
