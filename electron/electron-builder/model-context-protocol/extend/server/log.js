let electronLog = console

if (process.versions.electron) electronLog = require('../../../../preload/electron-log')

  exports = module.exports = electronLog

exports.electronLog = electronLog
