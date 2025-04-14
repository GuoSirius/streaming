const { logContext } = require('./hook')

// https://www.electron.build/app-builder-lib.interface.hooks#beforebuild
module.exports = function(beforeBuildContext) {
  // The function (or path to file or module id) to be run before dependencies are installed or rebuilt. Works when npmRebuild is set to true. Resolving to false will skip dependencies install or rebuild.

  // If provided and node_modules are missing, it will not invoke production dependencies check.

  logContext(beforeBuildContext, 'before-build')
}
