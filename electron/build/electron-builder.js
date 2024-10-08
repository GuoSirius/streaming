const path = require('node:path')
const { spawn } = require('node:child_process')
const { arch, platform  } = require('node:process')

const cfonts = require('cfonts')

require('../preload/environment')

const { logger } = require('../preload/js-utils')

const { versionConfig, demandLoadDependencies, recoverDependencies } = require('./electron-package')

const electronBuilderCli = '../../node_modules/electron-builder/cli.js'

const platformMap = {
  win: ['--win', '--ia32', '--x64', '--arm64', '--config', 'electron/electron-builder/default/electron-builder.yml'],
  win32: ['--win', '--ia32', '--config', 'electron/electron-builder/default/electron-builder.yml'],
  win64: ['--win', '--x64', '--config', 'electron/electron-builder/default/electron-builder.yml'],
  arm64: ['--win', '--arm64', '--config', 'electron/electron-builder/default/electron-builder.yml'],
  mac: ['--mac', '--universal',  '--config', 'electron/electron-builder/default/electron-builder.yml'],
  linux: ['--linux', '--arm64', '--armv7l', '--x64', '--config', 'electron/electron-builder/default/electron-builder.yml']
}

const BUILD_CONFIG = process.env.BUILD_CONFIG || 'default'

// 按需替换 package.json 依赖包
demandLoadDependencies()

let platformArch = 'linux'

// https://nodejs.org/dist/latest/docs/api/process.html#processplatform
if (platform === 'win32') {
  platformArch = 'win'

  // https://nodejs.org/dist/latest/docs/api/process.html#processarch
  if (arch === 'ia32') platformArch += '32'
  else if (arch === 'x64') platformArch += '64'
  else if (arch === 'arm' || arch === 'arm64') platformArch = 'arm64'
} else if (platform === 'darwin') platformArch = 'mac'

// 输出 正在执行的 应用名称
cfonts.say(`${BUILD_CONFIG}_${platform}_${arch}_${platformArch}_${versionConfig.version}`, {
  env: 'node',
  font: 'simple3d',
  align: 'center',
  gradient: ['red', '#00f'],
  // independentGradient: true,
  background: 'black'
})

const platformArgs = platformMap[platformArch] || platformMap['win']

if (BUILD_CONFIG !== 'default') {
  platformArgs.pop()
  platformArgs.push(`electron/electron-builder/${BUILD_CONFIG}/electron-builder.yml`)
}

platformArgs.unshift(path.join(__dirname, electronBuilderCli))
const electronBuilderProcess = spawn('node', platformArgs)

electronBuilderProcess.stdout.on('data', chunk => {
  logger.log(chunk.toString())
})

electronBuilderProcess.stdout.on('end', () => {
  logger.log('stdout end')
})

electronBuilderProcess.stderr.on('data', data => {
  logger.error(data.toString())
})

electronBuilderProcess.on('error', error => {
  // 进程结束时，恢复依赖包
  recoverDependencies(false)

  logger.error('electronBuilderProcess error', error)
})

electronBuilderProcess.on('close', (code, signal) => {
  // 进程结束时，恢复依赖包
  recoverDependencies(code === 0)

  logger.log(`electronBuilderProcess closed: ${code} and ${signal}`)
})
