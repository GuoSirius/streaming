module.exports = {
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
