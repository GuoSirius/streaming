const fs = require('fs')
const path = require('path')

const { glob, globSync } = require('glob')
const { copySync, emptyDirSync, removeSync, readFileSync, writeFileSync, ensureFileSync } = require('fs-extra')

const ProgressBar = require('progress')
const { minify, minify_sync } = require('terser')

const COMPRESS_CATEGORY = process.env.COMPRESS_CATEGORY

const MINIFY_REGEXP = /\.js$/
const MINIFIED_REGEXP = /(?<!node_modules)([ !'"`/\\])electron([/\\])/g
const NEED_REPLACE_REGEXP = /\.(js|env|ya?ml)$/

const MINIFY_PATHNAME = 'electron'
const MINIFIED_PATHNAME = 'electron-minified'

const MINIFY_PLAYER_PATHNAME = 'javascripts=='
const MINIFIED_PLAYER_PATHNAME = 'javascripts'

const ecma = 8 // void 0 // pass 5, 2015, 2016, etc to override compress and format's ecma options.
const esModule = false // Use when minifying an ES6 module.
const safari10 = false
const toplevel = true // set to true if you wish to enable top level variable and function name mangling and to drop unused variables and functions.
const keep_fnames = false
const keep_classnames = void 0

// https://github.com/terser/terser?tab=readme-ov-file#minify-options-structure
const MINIFY_OPTIONS = {
  ecma,
  module: esModule,
  safari10,
  toplevel,
  keep_fnames,
  keep_classnames,
  ie8: false,
  enclose: false, // pass true, or a string in the format of 'args[:values]'
  sourceMap: false, // https://github.com/terser/terser?tab=readme-ov-file#source-map-options
  nameCache: null || {},
  // https://github.com/terser/terser?tab=readme-ov-file#parse-options
  parse: {},
  // https://github.com/terser/terser?tab=readme-ov-file#compress-options
  compress: { // pass false to skip compressing entirely.
    ecma,
    module: esModule,
    toplevel,
    keep_fnames,
    keep_classnames,
    passes: 2,
    unused: false,
    sequences: true, // 20 or less is recommended.
    keep_fargs: true,
    expression: true, // Pass true to preserve completion values from terminal statements without return
    drop_console: true,
    drop_debugger: true,

    // https://github.com/terser/terser?tab=readme-ov-file#conditional-compilation-api
    global_defs: {
      '@debug': 'console.log',
      '@console.log==': 'alert'
    }
  },
  // https://github.com/terser/terser?tab=readme-ov-file#mangle-options
  mangle: {
    module: esModule,
    safari10,
    toplevel,
    keep_fnames,
    keep_classnames,
    reserved : ['self', 'process', 'globalThis'],

    // https://github.com/terser/terser?tab=readme-ov-file#mangle-properties-options
    properties: {
      // debug: '',
      regex: /[^\w-\s$]/,
      reserved : [],
      keep_quoted: 'strict'
    }
  },
  // https://github.com/terser/terser?tab=readme-ov-file#format-options
  format: {
    ecma,
    safari10,
    // webkit: true,
    // wrap_iife: true,
    indent_level: 2,
    preamble: `/* minified: ${Date.now()} */`,
  }
}

const code = `
  const process = require('process')

  const demo = { xxxxT: 2, yyyyyC: 2 }

  const { x: m, y: n } = demo

  let username = 'zhangsan'
  let password = '123456'

  debug(username)
  console.log(password)

  const a = process?.demo ?? '123'

  class DemoAbc {}

  function updateUsername() {
    let name = 'lisi'
    let _name = 'lisi'

    function handler() {
      username = name
    }

    function _handler() {}

    return handler()
  }

  function updatePassword() {
    let pwd = '888888'
    let _pwd = '888888'

    const handler = function() {
      password = pwd

      if (!(password <= _pwd)) _handler(_pwd)

      return pwd
    }

    const _handler = function(password) {
      alert(password)
    }

    return handler()
  }

  exports.password = password
  exports.updateUsername = updateUsername
`
const result = minify_sync(code, MINIFY_OPTIONS)

console.log('terser', result, MINIFY_OPTIONS.nameCache)

MINIFY_OPTIONS.nameCache = {}

if (COMPRESS_CATEGORY === 'player') manglePlayer()
else terserUglify()

function manglePlayer() {
  const pattern = `${MINIFY_PLAYER_PATHNAME}/**/*`

  const ignore = []

  emptyDirSync(MINIFIED_PLAYER_PATHNAME)

  const fileLists = getFileLists(pattern, ignore)

  const fileCount = fileLists.length

  const progressBar = new ProgressBar('压缩、混淆进度: :bar :current/:total :percent :rate/s :eta :elapsed', { total: fileCount })

  fileLists.forEach(file => {
    const filename = file.replace(MINIFY_PLAYER_PATHNAME, MINIFIED_PLAYER_PATHNAME)

    ensureFileSync(filename)

    progressBar.tick(1)

    if (!MINIFY_REGEXP.test(file)) return void copySync(file, filename)

    const code = readFileSync(file, 'utf8')

    const result = minify_sync(code, MINIFY_OPTIONS)

    const { code: content } = result

    writeFileSync(filename, content)
  })

  console.log('manglePlayer', MINIFY_OPTIONS.nameCache)
}

function terserUglify() {
  const pattern = [
    // `${MINIFY_PATHNAME}/**/*`,
    `${MINIFY_PATHNAME}/*`,
    `${MINIFY_PATHNAME}/!(electron-builder)/**/*`,
    `${MINIFY_PATHNAME}/electron-builder/*/*`,
    `${MINIFY_PATHNAME}/electron-builder/*/extend/**/*`,
    `${MINIFY_PATHNAME}/electron-builder/*/resources/**/*`,
    // `${MINIFY_PATHNAME}/!(dist|esm-cjs|electron-builder)/**/*`
  ]

  const ignore = [
    `${MINIFY_PATHNAME}/产品形态选型*`,
    `${MINIFY_PATHNAME}/build/hooks/*/hooks/**/*`,
    `${MINIFY_PATHNAME}/vendors/!(*vendors.js)`,
    `${MINIFY_PATHNAME}/@(dist|esm-cjs)/**/*`,
    // `${MINIFY_PATHNAME}/@(dist|esm-cjs|electron-builder)/**/*`
  ]

  emptyDirSync(MINIFIED_PATHNAME)

  const fileLists = getFileLists(pattern, ignore)

  const fileCount = fileLists.length

  const progressBar = new ProgressBar('压缩、混淆进度: :bar :current/:total :percent :rate/s :eta :elapsed', { total: fileCount })

  fileLists.forEach(file => {
    const filename = file.replace(MINIFY_PATHNAME, MINIFIED_PATHNAME)

    ensureFileSync(filename)

    progressBar.tick(1)

    if (/[/\\]vendors[/\\].*vendors\.js$/.test(file)) return void copySync(file, filename)

    let code = ''
    let finalCode = code

    if (NEED_REPLACE_REGEXP.test(file)) {
      code = readFileSync(file, 'utf8')
      finalCode = code.replace(MINIFIED_REGEXP, `$1${MINIFIED_PATHNAME}$2`)
    }

    if (!MINIFY_REGEXP.test(file)) {
      if (NEED_REPLACE_REGEXP.test(file)) writeFileSync(filename, finalCode)
      else copySync(file, filename)

      return
    }

    const result = minify_sync(finalCode, MINIFY_OPTIONS)

    const { code: content } = result

    writeFileSync(filename, content)
  })

  console.log('terserUglify', MINIFY_OPTIONS.nameCache)
}

function getFileLists(pattern, ignore) {
  const fileLists = globSync(pattern, {
    cwd: process.cwd(),
    dot: true,
    stat: true,
    mark: true,
    nodir: true,
    posix: false,
    realpath: true,
    // absolute: true,
    dotRelative: false,
    // withFileTypes: true,
    includeChildMatches: true,
    // string or string[], or an object with ignored and childrenIgnored methods.
    ignore
  })

  console.log(fileLists)

  return fileLists
}
