const esm = require('esm')

const options = {
  cjs: {
    vars: true,
    paths: true,
    cache: true,
    esModule: true,
    extensions: true,
    namedExports: true,
    mutableNamespace: true,
    dedefault: false,
    topLevelReturn: false
  },
  mainFields: ['main'],
  mode: 'auto', // all auto strict
  wasm: true,
  await: true,
  force: false,
  cache: true,
  sourceMap: true
}

// const requireESM = esm(module, options)
require = esm(module, options)
const requireESM = require

exports = module.exports = requireESM

exports.require = requireESM
exports.requireESM = requireESM
