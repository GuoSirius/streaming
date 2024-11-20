const path = require('node:path')

const { globSync } = require('glob')

const express = require('express')

const isEmpty = require('lodash/isEmpty')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

const moduleServiceMap = {}

function mountRoute(app) {
  const fileLists = globSync(['module/*/index.js'], {
    cwd: __dirname,
    stat: true,
    posix: true,
    dotRelative: true
  })

  fileLists.forEach(file => {
    const result = require(file)

    const moduleName = path.basename(path.dirname(file))

    const routePath = `/${moduleName}`

    const router = result?.router
    const service = result?.service

    const moduleService = service?.moduleService

    if (isFunction(router)) app.use(routePath, router)

    if (isPlainObject(moduleService) && !isEmpty(moduleService)) moduleServiceMap[moduleName] = moduleService
  })
}

exports = module.exports = mountRoute

exports.mountRoute = mountRoute

exports.moduleServiceMap = moduleServiceMap
