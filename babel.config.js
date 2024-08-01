const corejs = { version: 3, proposals: true }

module.exports = function (api) {
  api.cache(true)

  const presets = [
    [
      '@babel/preset-env',
      {
        corejs,
        targets: '> 0.25%, not dead',
        modules: 'auto',
        useBuiltIns: 'usage',
      }
    ]
  ]

  const plugins = [
    [
      '@babel/plugin-transform-runtime',
      {
        corejs,
        helpers: true,
        regenerator: true,
        useESModules: false,
        absoluteRuntime: true
      }
    ],
    '@babel/plugin-proposal-class-properties',
    '@babel/plugin-syntax-dynamic-import',
    '@babel/plugin-proposal-optional-chaining',
    '@babel/plugin-proposal-nullish-coalescing-operator'
  ]

  return { presets, plugins }
}
