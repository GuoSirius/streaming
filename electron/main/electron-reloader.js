const { isDev, electronDebug } = require('./main-vendors')

try {
  const electronReloader = require('electron-reloader')

  electronReloader(module, {
    debug: true,
    watchRenderer: true,
    // ignore: [
    //   /(^|[/\\])\..+/,
    //   /\.(map|chm|log|pdf|docx?|xlsx?|pptx?)$/i,
    //   /(node_modules|out|dist|build|medias)/i
    // ]
  })
} catch (error) {
  // TODO
}

electronDebug({ isEnabled: true, showDevTools: isDev })
