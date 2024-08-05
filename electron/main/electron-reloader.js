const { isDev, electronDebug } = require('../vendors/main-vendors')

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

electronDebug({ isEnabled: true, showDevTools: isDev })
