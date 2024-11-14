const path = require('node:path')

const { globSync } = require('glob')

const express = require('express')

const isEmpty = require('lodash/isEmpty')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

const deviceServiceMap = {}

function mountRoute(app) {
  const fileLists = globSync(['device/*/index.js'], {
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
    const deviceService = result?.deviceService

    if (isFunction(router)) app.use(routePath, router)

    if (isPlainObject(deviceService) && !isEmpty(deviceService)) deviceServiceMap[moduleName] = deviceService
  })
}

exports = module.exports = mountRoute

exports.mountRoute = mountRoute

exports.deviceServiceMap = deviceServiceMap
