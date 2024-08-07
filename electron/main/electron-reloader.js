const { isDev } = require('../vendors/main-vendors')

function electronReloader() {
  if (!isDev) return

  try {
    const electronReloader = require('electron-reloader')

    electronReloader(module, {
      debug: true,
      watchRenderer: true,
      // ignore: [
      //   /(^|[/\\])\..+/,
      //   /\.(map|chm|log|pdf|docx?|xlsx?|pptx?)$/i,
      //   /(node_modules|out|dist|build|medias|vendors|esm-cjs|electron-builder)/i
      // ]
    })
  } catch (error) {
    // TODO
  }
}

exports = module.exports = electronReloader

exports.electronReloader = electronReloader
