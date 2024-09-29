const { minify } = require('terser')

const ecma = void 0 // pass 5, 2015, 2016, etc to override compress and format's ecma options.
const esModule = false // Use when minifying an ES6 module.
const safari10 = false
const toplevel = false // set to true if you wish to enable top level variable and function name mangling and to drop unused variables and functions.
const keep_fnames = true
const keep_classnames = void 0

const MINIFY_OPTIONS = {
  ecma,
  module: esModule,
  safari10,
  toplevel,
  keep_fnames,
  keep_classnames,
  ie8: false,
  enclose: false, // pass true, or a string in the format of 'args[:values]'
  sourceMap: false,
  nameCache: null,
  parse: { // https://github.com/terser/terser?tab=readme-ov-file#parse-options
    // TODO
  },
  compress: { // pass false to skip compressing entirely.
    ecma,
    module: esModule,
    keep_fnames,
    keep_classnames,
    passes: 2,
    unused: false,
    toplevel: true,
    expression: true,
    drop_console: true,
    drop_debugger: true,

    global_defs: { // https://github.com/terser/terser?tab=readme-ov-file#conditional-compilation-api
      '@debug': 'console.log'
    }
  },
  mangle: {
    module: esModule,
    safari10,
    toplevel,
    keep_fnames,
    keep_classnames,

    // properties: { // mangle property options
    //   keep_quoted: true
    // }
  },
  format: {
    ecma,
    safari10,
    webkit: true,
    wrap_iife: true,
    indent_level: 2,
    preamble: `/* minified: ${Date.now()} */`,
  }
}

console.log('terser')
