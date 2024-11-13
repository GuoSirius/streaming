const path = require('node:path')

const { globSync } = require('glob')

const express = require('express')

const isFunction = require('lodash/isFunction')

function mountRoute(app) {
  const fileLists = globSync(['device/*/index.js'], {
    cwd: __dirname,
    stat: true,
    posix: true,
    dotRelative: true
  })

  fileLists.forEach(file => {
    const result = require(file)

    if (!isFunction(result?.router)) return

    const moduleName = path.basename(path.dirname(file))

    const routePath = `/${moduleName}`

    app.use(routePath, result.router)
  })
}

exports = module.exports = mountRoute
