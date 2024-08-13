import {
  loadEnv,
  defineConfig,
  defineViteConfig,
  swcPlugin,
  bytecodePlugin,
  externalizeDepsPlugin,
  splitVendorChunkPlugin
} = require('electron-vite')

import topLevelAwait from 'vite-plugin-top-level-await'
import commonjsExternals from 'vite-plugin-commonjs-externals'

import builtinModules from 'builtin-modules'

import { name } from './package.json'

const commonjsPackages = [...builtinModules]

const bytecodePluginOptions = {
  removeBundleJS: true,
  transformArrowFunctions: true,
  chunkAlias: [],
  protectedStrings: []
}

export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode` in the current working directory.
  // By default, only env variables prefixed with `MAIN_VITE_`, `PRELOAD_VITE_` and `RENDERER_VITE_` are loaded,
  // unless the third parameter `prefixes` is changed.
  const env = loadEnv(mode, process.cwd(), '')

  // process.env.ELECTRON_EXEC_PATH = '/path/to/electron-x64/electron.app'

  return {
    main: {
      build: {
        target: 'node20',
        plugins: [
          swcPlugin(),
          bytecodePlugin(bytecodePluginOptions),
          externalizeDepsPlugin({ exclude: ['lowdb'] })
        ],
        rollupOptions: {
          input: {
            index: resolve(__dirname, 'electron/main/index.js')
          }
        }
      }
    },
    preload: {
      build: {
        plugins: [
          bytecodePlugin(bytecodePluginOptions),
          externalizeDepsPlugin()
        ],
        rollupOptions: {
          input: {
            index: resolve(__dirname, 'electron/preload/index.js')
          },
          output: {
            manualChunks(id) {
              if (id.includes('lowdb')) {
                return 'lowdb'
              }
            }
          }
        }
      }
    },
    renderer: defineViteConfig(({ command, mode }) => {
      return {
        root: '.',
        plugins: [splitVendorChunkPlugin()],
        build: {
          rollupOptions: {
            input: {
              index: resolve(__dirname, 'index.html')
            }
          }
        }
      }
    })
  }
})
