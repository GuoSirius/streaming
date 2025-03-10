const koffi = require('koffi')

const trim = require('lodash/trim')
const forEach = require('lodash/forEach')
const castArray = require('lodash/castArray')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')
const isPlainObject = require('lodash/isPlainObject')

// 为了兼容 ffi-napi
function Library(linkLibraryFilename, linkLibraryMethodMap, linkedLibraryMethodMap = {}, needCLikePrototype = false) {
  const linkLibrary = koffi.load(linkLibraryFilename)

  if (!isPlainObject(linkedLibraryMethodMap)) linkedLibraryMethodMap = {}

  forEach(linkLibraryMethodMap, (item, name) => {
    if (isString(item)) linkedLibraryMethodMap[name] = linkLibrary.func(item)
    else if (isArray(item)) {
      if (needCLikePrototype) {
        let [returnType = 'void', argumentTypeLists = []] = item

        if (!isString(returnType)) returnType = 'void'

        returnType = trim(returnType)

        argumentTypeLists = castArray(argumentTypeLists)
          .filter(item => isString(item))
          .map(item => trim(item))
          .filter(item => !!item)

        const argumentType = argumentTypeLists
          .map(item => {
            if (!item.includes('*')) return item

            if (/(int|short|long|float|double)/i.test(item)) return `_Inout_ ${item}`

            return `_Out_ ${item}`
          })
          .join(', ')

        const cLikePrototype = `${returnType} ${name}(${argumentType})`

        linkedLibraryMethodMap[name] = linkLibrary.func(cLikePrototype)
      } else linkedLibraryMethodMap[name] = linkLibrary.func(name, ...item)
    }
  })

  // linkedLibraryMethodMap.getLicensePath = linkLibrary.func('int GetLicensePath(_Out_ uchar *, _Out_ int *)')
  // linkedLibraryMethodMap.getLicensePath = linkLibrary.func('int GetLicensePath(_Out_ uchar *, _Inout_ int *)')

  return linkedLibraryMethodMap
}

koffi.Library = Library

exports = module.exports = koffi

exports.koffi = koffi
