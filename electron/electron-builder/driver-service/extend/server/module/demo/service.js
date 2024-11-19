// const {} = require('./linked-library')

const moduleService = {}

function open() {
  // body...
}

function read() {
  // body...
}

function close() {
  // body...
}

exports = module.exports = open

exports.open = open
exports.read = read
exports.close = close

exports.moduleService = moduleService

moduleService.open = open
moduleService.read = read
moduleService.close = close
