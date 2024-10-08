const keys = require('lodash/keys')

const logging = fixConsole()

const logger = logging

function fixConsole() {
  const key = 'log'

  // eslint-disable-next-line no-console
  const result = console[key]

  keys(console).forEach(key => {
    // eslint-disable-next-line no-console
    result[key] = console[key]
  })

  return result
}

exports = module.exports = logger

exports.logger = logger
exports.logging = logging
exports.fixConsole = fixConsole
