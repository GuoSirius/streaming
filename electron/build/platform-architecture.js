const { arch, platform  } = require('node:process')

const cfonts = require('cfonts')

require('../preload/environment')

const { versionConfig } = require('./electron-package')

const BUILD_CONFIG = process.env.BUILD_CONFIG || 'default'
const BUILD_ARCHITECTURE = process.env.BUILD_ARCHITECTURE || ''

let platformArch = 'linux'

// https://nodejs.org/dist/latest/docs/api/process.html#processplatform
if (platform === 'win32') {
  platformArch = 'win'

  // https://nodejs.org/dist/latest/docs/api/process.html#processarch
  if (!/^\*|all$/i.test(BUILD_ARCHITECTURE)) {
    if (arch === 'ia32' || BUILD_ARCHITECTURE === 'ia32' || BUILD_ARCHITECTURE === 'win32') platformArch += '32'
    else if (arch === 'x64' || BUILD_ARCHITECTURE === 'x64' || BUILD_ARCHITECTURE === 'win64') platformArch += '64'
    else if (arch === 'arm' || arch === 'arm64' || BUILD_ARCHITECTURE === 'arm' || BUILD_ARCHITECTURE === 'arm64') platformArch = 'arm64'
  }
} else if (platform === 'darwin') platformArch = 'mac'

function printCfonts() {
  // 输出 正在执行的 应用名称
  cfonts.say(`${BUILD_CONFIG}_${platform}_${arch}_${platformArch}_${versionConfig.version}`, {
    env: 'node',
    font: 'simple3d',
    align: 'center',
    gradient: ['red', '#00f'],
    // independentGradient: true,
    background: 'black'
  })
}

exports = module.exports = printCfonts

exports.printCfonts = printCfonts

exports.platformArch = platformArch

exports.BUILD_CONFIG = BUILD_CONFIG
exports.BUILD_ARCHITECTURE = BUILD_ARCHITECTURE

