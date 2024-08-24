const { autoUpdater } = require('electron-updater')

const electronLog = require('../preload/electron-log')

const { updateElectronLogTransport } = electronLog

const autoUpdateLogger = electronLog.create({ logId: 'electron-updater' })

updateElectronLogTransport(autoUpdateLogger, 'auto-updater')

autoUpdater.logger = autoUpdateLogger

function autoUpdate() {
  autoUpdater.checkForUpdatesAndNotify()

  autoUpdater.on('error', error => {
    electronLog.error('error', error)
  })

  autoUpdater.on('checking-for-update', () => {
    electronLog.info('checking-for-update')
  })

  autoUpdater.on('update-not-available', information => {
    electronLog.info('update-not-available', information)
  })

  autoUpdater.on('update-available', information => {
    electronLog.info('update-available', information)
  })

  autoUpdater.on('download-progress', progressInformation => {
    electronLog.info('download-progress', progressInformation)
  })

  autoUpdater.on('update-downloaded', information => {
    electronLog.info('update-downloaded', information)
  })
}

exports = module.exports = autoUpdate

exports.autoUpdate = autoUpdate
