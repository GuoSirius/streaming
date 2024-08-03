const { isDev, electronDebug } = require('./main-vendors')

try {
  const electronReloader = require('electron-reloader')

  electronReloader(module, { debug: true, watchRenderer:true })
} catch (error) {
  // TODO
}

electronDebug({ isEnabled: true, showDevTools: isDev })
