const path = require('node:path')
const { spawn } = require('node:child_process')

require('../preload/environment')

const { logger, loadYAML } = require('../preload/node-utils')

const { printCfonts, BUILD_CONFIG } = require('./platform-architecture')

const electronCli = '../../node_modules/electron/cli.js'

printCfonts()

const platformArgs = ['electron', '--inspect', '--trace-deprecation', '--inspect-brk-electron', '.']

const { main = 'electron/main/index.js' } = loadYAML(path.join(__dirname, `../electron-builder/${BUILD_CONFIG}/config.yaml`))

console.log(main)
console.log(path.join(__dirname, `../electron-builder/${BUILD_CONFIG}/config.yaml`))

platformArgs.pop()
platformArgs.push(main)

platformArgs.shift()
platformArgs.unshift(path.join(__dirname, electronCli))

const electronProcess = spawn('node', platformArgs)

electronProcess.stdout.on('data', chunk => {
  logger.log(chunk.toString())
})

electronProcess.stdout.on('end', () => {
  logger.log('stdout end')
})

electronProcess.stderr.on('data', data => {
  logger.error(data.toString())
})

electronProcess.on('error', error => {
  logger.error('electronProcess error', error)
})

electronProcess.on('close', (code, signal) => {
  logger.log(`electronProcess closed: ${code} and ${signal}`)
})
