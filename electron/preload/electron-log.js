let electronLog = null

const IS_MAIN = process.type === 'browser'
const IS_RENDERER = process.type === 'renderer'

if (IS_MAIN) {
  electronLog = require('electron-log/main')

  electronLog.transports.file.level = 'info'

  electronLog.initialize({ spyRendererConsole: false })
} else electronLog = require('electron-log/renderer')

electronLog.errorHandler.startCatching()

exports = module.exports = electronLog

exports.electronLog = electronLog

exports.IS_MAIN = IS_MAIN
exports.IS_RENDERER = IS_RENDERER
