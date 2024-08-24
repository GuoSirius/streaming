const { autoUpdater } = require('electron-updater')

const { getAppConfig } = require('../preload/electron-path')
const { createElectronLogInstance } = require('../preload/electron-log')

const { IS_DEBUG, ENABLE_APPLICATION_LOG } = getAppConfig()

const autoUpdateLogger = createElectronLogInstance({ logId: 'electron-updater' }, 'auto-updater')

if (IS_DEBUG || ENABLE_APPLICATION_LOG) autoUpdater.logger = autoUpdateLogger

function autoUpdate() {
  autoUpdater.checkForUpdatesAndNotify()

  autoUpdater.on('error', error => {
    if (IS_DEBUG) autoUpdateLogger.error('error', error)
  })

  autoUpdater.on('checking-for-update', () => {
    if (IS_DEBUG) autoUpdateLogger.info('checking-for-update')
  })

  autoUpdater.on('update-not-available', information => {
    if (IS_DEBUG) autoUpdateLogger.info('update-not-available', information)
  })

  autoUpdater.on('update-available', information => {
    if (IS_DEBUG) autoUpdateLogger.info('update-available', information)
  })

  autoUpdater.on('download-progress', progressInformation => {
    if (IS_DEBUG) autoUpdateLogger.info('download-progress', progressInformation)
  })

  autoUpdater.on('update-downloaded', information => {
    if (IS_DEBUG) autoUpdateLogger.info('update-downloaded', information)
  })
}

exports = module.exports = autoUpdate

exports.autoUpdate = autoUpdate

exports.autoUpdateLogger = autoUpdateLogger
