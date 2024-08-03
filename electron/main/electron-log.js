const electronLog = require('electron-log')

electronLog.transports.file.level = 'info'

exports = module.exports = electronLog

exports.electronLog = electronLog
