const requireESM = require('./require-esm')

const path = require('node:path')

// import('electron-serve')
// const electronServe = requireESM('electron-serve')

function handleProtocolSession(name) {
  // const loadURL = electronServe({
  //   // partition: name,
  //   // scheme: name,
  //   hostname: '-',
  //   file: 'index.html',
  //   directory: './',
  //   isCorsEnabled: true
  // })
}

exports = module.exports = handleProtocolSession

exports.handleProtocolSession = handleProtocolSession
