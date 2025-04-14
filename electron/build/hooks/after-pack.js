const { logContext } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#afterpack
module.exports = async function(afterPackContext) {
  // The function (or path to file or module id) to be run after pack (but before pack into distributable format and sign). Same setup as beforePack

  logContext(afterPackContext, 'after-pack')

  // const { appOutDir } = afterPackContext
  // const packageFilename = `${appOutDir}/resources/app.asar.unpacked/package.json`
}
