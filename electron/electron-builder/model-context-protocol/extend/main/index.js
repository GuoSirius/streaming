const path = require('node:path')
const { fork } = require('node:child_process')

const { initializeTray } = require('../../../../main/electron-tray')

require('../server')

// fork(path.join(__dirname, '../server/index.js'))

initializeTray()
