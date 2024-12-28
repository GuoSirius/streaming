const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const mergeWith = require('lodash/mergeWith')
const cloneDeep = require('lodash/cloneDeep')
const trim = require('lodash/trim')
const forEach = require('lodash/forEach')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')

const { IS_MAC, IS_LINUX, IS_WINDOWS, arch, platform, platformArch } = require('../platform-architecture')

const { LINK_LIBRARY_PATH_NAME } = require('./constant')

const CHARSET = IS_WINDOWS ? void 0 : 'utf8'

// win32 win64 platform/architecture mac darwin
function getLinkLibraryFilename(dirname, filename, platformArchitecture = platform) {
  if (!isString(dirname)) dirname = __dirname

  if (!isString(filename)) filename = ''

  if (!isString(platformArchitecture)) platformArchitecture = `${platform}/${arch}`

  dirname = trim(dirname)
  filename = trim(filename)
  platformArchitecture = trim(platformArchitecture)

  const moduleName = path.basename(dirname)

  let message = ''

  function handler() {
    let linkLibraryFilename = path.resolve(path.join(dirname, LINK_LIBRARY_PATH_NAME, platformArchitecture, filename))

    if (!fsExtra.existsSync(linkLibraryFilename)) {
      message = message || `${moduleName} 指定平台架构 ${platform}/${arch}@${platformArchitecture} 下的文件 ${linkLibraryFilename} 不存在！！！`

      linkLibraryFilename = ''

      return linkLibraryFilename
    }

    const stats = fsExtra.statSync(linkLibraryFilename)

    if (!stats.isFile()) {
      message = message || `${moduleName} 指定平台架构 ${platform}/${arch}@${platformArchitecture} 下的文件 ${linkLibraryFilename} 不合法！！！`

      linkLibraryFilename = ''

      return linkLibraryFilename
    }

    return linkLibraryFilename
  }

  let linkLibraryFilename = handler()

  if (linkLibraryFilename) return linkLibraryFilename

  const inputPlatformArchitecture = platformArchitecture

  const expectedPlatformArchitectureLists = getExpectedPlatformArchitectureLists()

  forEach(expectedPlatformArchitectureLists, item => {
    if (item === inputPlatformArchitecture) return

    platformArchitecture = item

    linkLibraryFilename = handler()

    if (linkLibraryFilename) return false
  })

  if (message) console.log(message)

  return linkLibraryFilename
}

function copyLicenseFile(dirname, filename, destination, platformArchitecture = platform) {
  const licenseFilename = getLinkLibraryFilename(dirname, filename, platformArchitecture)

  if (!licenseFilename) return false

  if (!isString(destination)) destination = ''

  destination = path.resolve(path.join(destination, filename))

  fsExtra.ensureFileSync(destination)

  fsExtra.copySync(licenseFilename, destination)

  return true
}

function mergeLinkLibraryMethod(...rest) {
  return mergeWith(...rest, (destValue, srcValue, key, dest, src, stack) => {
    if (isArray(srcValue)) return cloneDeep(srcValue)
  })
}

function getExpectedPlatformArchitectureLists() {
  const expectedPlatformArchitectureLists = [`${platform}/${arch}`]

  if (IS_WINDOWS) {
    expectedPlatformArchitectureLists.push('win32', 'win64')
  } else if (IS_LINUX) {
    expectedPlatformArchitectureLists.push('linux', 'openbsd', 'freebsd')
  } else if (IS_MAC) {
    expectedPlatformArchitectureLists.push('mac', 'darwin')
  }

  return expectedPlatformArchitectureLists
}

exports = module.exports = getLinkLibraryFilename

exports.getLinkLibraryFilename = getLinkLibraryFilename

exports.CHARSET = CHARSET

exports.copyLicenseFile = copyLicenseFile
exports.mergeLinkLibraryMethod = mergeLinkLibraryMethod
exports.getExpectedPlatformArchitectureLists = getExpectedPlatformArchitectureLists
