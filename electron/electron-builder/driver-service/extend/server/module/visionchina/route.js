const { Router } = require('express')

const { registerModuleService } = require('../../helper')

const { USE_KOFFI } = require('../constant')

let service = null

if (USE_KOFFI) service = require('./koffi-service')
else service = require('./service')

const { moduleService } = service

const router = Router()

registerModuleService(router, moduleService)

exports = module.exports = router
