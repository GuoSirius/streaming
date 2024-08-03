try {
  const electronReloader = require('electron-reloader')

  electronReloader(module, { debug: true, watchRenderer:true })
} catch (error) {
  // TODO
}
