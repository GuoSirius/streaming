const { arch, platform  } = require('node:process')

let platformArch = 'linux'

// https://nodejs.org/dist/latest/docs/api/process.html#processplatform
if (platform === 'win32') {
  platformArch = 'win'

  // https://nodejs.org/dist/latest/docs/api/process.html#processarch
  if (arch === 'ia32') platformArch += '32'
  else if (arch === 'x64') platformArch += '64'
  else if (arch === 'arm' || arch === 'arm64') platformArch = 'arm64'
} else if (platform === 'darwin') platformArch = 'mac'

exports.arch = arch
exports.platform = platform
exports.platformArch = platformArch
