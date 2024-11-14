const path = require('node:path')

const gracefulFS = require('graceful-fs')

const { platform, platformArch } = require('../platform-architecture')

const { LINK_LIBRARY_PATH_NAME } = require('./constant')

function getLinkLibrary(dirname, filename, needFixPlatformArch = false) {}

exports = module.exports = getLinkLibrary

exports.getLinkLibrary = getLinkLibrary
