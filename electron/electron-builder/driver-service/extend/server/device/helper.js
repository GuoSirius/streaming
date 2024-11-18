const path = require('node:path')

const fsExtra = require('fs-extra')
const gracefulFS = require('graceful-fs')

const isString = require('lodash/isString')

const { IS_MAC, IS_LINUX, IS_WINDOWS, arch, platform, platformArch } = require('../platform-architecture')

const { LINK_LIBRARY_PATH_NAME } = require('./constant')

// win32 win64 platform/architecture mac darwin
function getLinkLibraryFilename(dirname, filename, platformArchitecture = `${platform}/${arch}`) {
  let linkLibraryFilename = path.resolve(path.join(dirname, LINK_LIBRARY_PATH_NAME, platformArchitecture, filename))

  return linkLibraryFilename
}

exports = module.exports = getLinkLibraryFilename

exports.getLinkLibraryFilename = getLinkLibraryFilename
