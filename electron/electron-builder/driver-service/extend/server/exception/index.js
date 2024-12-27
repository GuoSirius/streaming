const path = require('node:path')

const { globSync } = require('glob')

const forEach = require('lodash/forEach')
const isEmpty = require('lodash/isEmpty')
const isPlainObject = require('lodash/isPlainObject')

loadExceptionMap()

function loadExceptionMap() {
  const fileLists = globSync(['*.js'], {
    cwd: __dirname,
    stat: true,
    posix: true,
    dotRelative: true,
    ignore: ['index.js']
  })

  fileLists.forEach(file => {
    const result = require(file)

    if (!isPlainObject(result)) return

    const moduleName = path.basename(file, '.js')

    loadExceptionMap[moduleName] = result

    forEach(result, (item, key) => {
      loadExceptionMap[key] = item
    })
  })

  return loadExceptionMap
}

loadExceptionMap.UNKNOWN_CODE = 1
loadExceptionMap.UNKNOWN_MESSAGE = 'UNKNOWN'
loadExceptionMap[loadExceptionMap.UNKNOWN_CODE] = loadExceptionMap.UNKNOWN_MESSAGE

loadExceptionMap.SUCCESS_CODE = 0
loadExceptionMap.SUCCESS_MESSAGE = 'SUCCESS'
loadExceptionMap[loadExceptionMap.SUCCESS_CODE] = loadExceptionMap.SUCCESS_MESSAGE

loadExceptionMap.FAILURE_CODE = -1
loadExceptionMap.FAILURE_MESSAGE = 'FAILURE'
loadExceptionMap[loadExceptionMap.FAILURE_CODE] = loadExceptionMap.FAILURE_MESSAGE

exports = module.exports = loadExceptionMap

exports.loadExceptionMap = loadExceptionMap
