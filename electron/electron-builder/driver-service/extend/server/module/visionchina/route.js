const { Router } = require('express')

const { registerModuleService } = require('../../helper')

const { moduleService } = require('./service')

const router = Router()

registerModuleService(router, moduleService)

exports = module.exports = router
