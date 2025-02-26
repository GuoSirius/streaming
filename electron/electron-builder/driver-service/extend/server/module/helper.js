const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const mergeWith = require('lodash/mergeWith')
const cloneDeep = require('lodash/cloneDeep')
const trim = require('lodash/trim')
const trimEnd = require('lodash/trimEnd')
const forEach = require('lodash/forEach')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')
const isInteger = require('lodash/isInteger')

const iconv = require('iconv-lite')

const { IS_MAC, IS_LINUX, IS_WINDOWS, arch, platform, platformArch } = require('../platform-architecture')
const electronLog = require('../log')

const { LINK_LIBRARY_PATH_NAME } = require('./constant')

const CHARSET = IS_WINDOWS ? true : 'utf8'

// GB2312 -> GBK -> GB18030 -> utf8
function decodeByChinese(buffer, isLatestChinese = CHARSET, maxNullCount = 1) {
  if (!isString(buffer) && !Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer)

  if (isInteger(isLatestChinese)) {
    maxNullCount = isLatestChinese
    isLatestChinese = CHARSET
  }

  if (maxNullCount === 0) maxNullCount = false

  if (maxNullCount !== false) {
    const needTrim = maxNullCount === true

    maxNullCount = Math.max(Number.parseInt(maxNullCount, 10) || 1, 1)

    let nullCount = 0

    const nonNullByteLists = []

    if (Buffer.isBuffer(buffer)) {
      forEach(buffer, item => {
        if (item === 0x00) nullCount++

        if (nullCount >= maxNullCount) return false

        nonNullByteLists.push(item)
      })

      buffer = Buffer.from(nonNullByteLists)
    } else if (needTrim) buffer = trim(buffer, '\0')
    else buffer = trimEnd(buffer, '\0')
  }

  let codec = 'GB18030'

  if (isLatestChinese === null) codec = 'GBK'
  else if (!isLatestChinese) codec = 'GB2312'
  else if (/^\s*utf\s*-?\s*8\s*$/i.test(isLatestChinese)) codec = 'utf8'
  else if (iconv.encodingExists(isLatestChinese)) codec = isLatestChinese

  const content = iconv.decode(buffer, codec)

  return content
}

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
      message += `${moduleName} 指定平台架构 ${platform}/${arch}@${platformArchitecture} 下的文件 ${linkLibraryFilename} 不存在！！！\r\n`

      linkLibraryFilename = ''

      return linkLibraryFilename
    }

    const stats = fsExtra.statSync(linkLibraryFilename)

    if (!stats.isFile()) {
      message += `${moduleName} 指定平台架构 ${platform}/${arch}@${platformArchitecture} 下的文件 ${linkLibraryFilename} 不合法！！！\r\n`

      linkLibraryFilename = ''

      return linkLibraryFilename
    }

    message = ''
    linkLibraryFilename = linkLibraryFilename.replace('app.asar', 'app.asar.unpacked')

    // electronLog.log(linkLibraryFilename)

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

  if (message) electronLog.log(message)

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
    expectedPlatformArchitectureLists.push('win32', 'win64', arch)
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

exports.decodeByChinese = decodeByChinese

exports.copyLicenseFile = copyLicenseFile
exports.mergeLinkLibraryMethod = mergeLinkLibraryMethod
exports.getExpectedPlatformArchitectureLists = getExpectedPlatformArchitectureLists
