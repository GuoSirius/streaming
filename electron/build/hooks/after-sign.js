const { logContext } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#aftersign
module.exports = async function(afterPackContext) {
  // The function (or path to file or module id) to be run after pack and sign (but before pack into distributable format). Same setup as beforePack

  logContext(afterPackContext, 'after-sign')
}
