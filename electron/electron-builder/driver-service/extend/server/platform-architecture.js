const { arch, platform  } = require('node:process')

const IS_MAC = platform === 'darwin'
const IS_WINDOWS = platform === 'win32'
const IS_LINUX = !IS_MAC && !IS_WINDOWS

let platformArch = 'linux'

// https://nodejs.org/dist/latest/docs/api/process.html#processplatform
if (IS_WINDOWS) {
  platformArch = 'win'

  // https://nodejs.org/dist/latest/docs/api/process.html#processarch
  if (arch === 'ia32') platformArch += '32'
  else if (arch === 'x64') platformArch += '64'
  // else if (arch === 'arm' || arch === 'arm64') platformArch = 'arm64'
} else if (IS_MAC) platformArch = 'mac'

exports.IS_MAC = IS_MAC
exports.IS_LINUX = IS_LINUX
exports.IS_WINDOWS = IS_WINDOWS

exports.arch = arch
exports.platform = platform
exports.platformArch = platformArch
