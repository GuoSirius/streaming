const path = require('node:path')

const dotenv = require('dotenv')
const dotenvExpand = require('dotenv-expand')

require('./js-utils')

const config = dotenv.config({
  // debug: true,
  // path: path.resolve(process.cwd(), '.env'),
  path: path.resolve(__dirname, '../../.env'),
  encoding: 'utf8'
})

dotenvExpand.expand(config)

const { error, parsed } = config

module.exports = error ? {} : parsed
