const { autoUpdater } = require('electron-updater')

const electronLog = require('../preload/electron-log')

autoUpdater.logger = electronLog

function autoUpdate() {
  autoUpdater.checkForUpdatesAndNotify()

  autoUpdater.on('error', error => {})
  autoUpdater.on('checking-for-update', () => {})
  autoUpdater.on('update-not-available', information => {})
  autoUpdater.on('update-available', information => {})
  autoUpdater.on('download-progress', progressInformation => {})
  autoUpdater.on('update-downloaded', information => {})
}

exports = module.exports = autoUpdate

exports.autoUpdate = autoUpdate
