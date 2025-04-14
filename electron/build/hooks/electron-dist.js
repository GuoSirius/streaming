const { logContext } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#electrondist
module.exports = function(prepareApplicationStageDirectoryOptions) {
  // The function (or path to file or module id) to be run when staging the electron artifact environment. Returns the path to custom Electron build (e.g. ~/electron/out/R) or folder of electron zips.

  // Zip files must follow the pattern electron-v${version}-${platformName}-${arch}.zip, otherwise it will be assumed to be an unpacked Electron app directory

  logContext(prepareApplicationStageDirectoryOptions, 'electron-dist')
}
