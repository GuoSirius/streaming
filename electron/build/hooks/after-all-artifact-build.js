const { logContext, updateVersion } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#afterallartifactbuild
module.exports = async function(buildResult) {
  // The function (or path to file or module id) to be run after all artifacts are built.

  logContext(buildResult, 'after-all-artifact-build')

  updateVersion()

  return []
}
