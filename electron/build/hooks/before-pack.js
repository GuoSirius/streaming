const { logContext } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#beforepack
module.exports = function(beforePackContext) {
  // The function (or path to file or module id) to be run before pack.

  logContext(beforePackContext, 'before-pack')
}
