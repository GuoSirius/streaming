const { app } = require('electron')

const electronLog = require('../preload/electron-log')

function electronDevtoolsInstaller() {
  try {
    const { default: installExtension, VUEJS_DEVTOOLS, VUEJS3_DEVTOOLS, REACT_DEVELOPER_TOOLS } = require('electron-devtools-installer')

    app.whenReady().then(() => {
      installExtension([VUEJS_DEVTOOLS, VUEJS3_DEVTOOLS, REACT_DEVELOPER_TOOLS])
        .then(name => electronLog.log('Added Extension: ', name))
        .catch(error => electronLog.error('An error occurred: ', error))
    })
  } catch (error) {
    // TODO
  }
}

exports = module.exports = electronDevtoolsInstaller

exports.electronDevtoolsInstaller = electronDevtoolsInstaller
