const { logContext } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#afterextract
module.exports = function(packContext) {
  // The function (or path to file or module id) to be run after the prebuilt Electron binary has been extracted to the output directory Same setup as beforePack

  logContext(packContext, 'after-extract')
}
