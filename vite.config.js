import merge from 'lodash/merge'

import { resolve } from 'node:path'

import { loadEnv, defineConfig } from 'vite'

import legacy from '@vitejs/plugin-legacy'
import topLevelAwait from 'vite-plugin-top-level-await'
import commonjsExternals from 'vite-plugin-commonjs-externals'

const commonjsPackages = []

const NODE_MAJOR_VERSION = 'node22'
const LIBRARY_MAP = {
  Visionchina: {
    entry: resolve(__dirname, 'electron/electron-builder/driver-service/extend/server/server.js'),
    name: 'Visionchina',
    fileName: 'visionchina',
    target: NODE_MAJOR_VERSION,
  },
  JSVendors: {
    entry: resolve(__dirname, 'electron/vendors/js-esm-module.js'),
    name: 'JSVendors',
    fileName: 'js-vendors',
  },
  NodeVendors: {
    entry: resolve(__dirname, 'electron/vendors/node-esm-module.js'),
    name: 'NodeVendors',
    fileName: 'node-vendors',
    target: NODE_MAJOR_VERSION,
  },
  Vendors: {
    entry: resolve(__dirname, 'electron/vendors/esm-module.js'),
    name: 'Vendors',
    fileName: 'vendors',
    target: NODE_MAJOR_VERSION,
  },
  MainVendors: {
    entry: resolve(__dirname, 'electron/vendors/main-esm-module.js'),
    name: 'MainVendors',
    fileName: 'main-vendors',
    target: NODE_MAJOR_VERSION,
  },
  RendererVendors: {
    entry: resolve(__dirname, 'electron/vendors/renderer-esm-module.js'),
    name: 'RendererVendors',
    fileName: 'renderer-vendors',
    target: NODE_MAJOR_VERSION,
  },
  ElectronMainProcess: {
    entry: resolve(__dirname, 'electron/main/electron-main-process.js'),
    name: 'ElectronMainProcess',
    fileName: 'electron-main-process',
    target: NODE_MAJOR_VERSION,
  }
}

// https://cn.vitejs.dev/config/
export default defineConfig(({ command, mode, isSsrBuild, isPreview }) => {
  // 根据当前工作目录中的 `mode` 加载 .env 文件
  // 设置第三个参数为 '' 来加载所有环境变量，而不管是否有 `VITE_` 前缀。
  const env = loadEnv(mode, process.cwd(), '')

  const library = LIBRARY_MAP[env.BUILD_LIBRARY_NAME]

  const commonConfig = {
    root: process.cwd(),
    base: '/',
    publicDir: 'public',
    cacheDir: 'node_modules/.vite',
    envDir: './',
    appType: 'custom', // spa | mpa | custom
    logLevel: 'info',
    clearScreen: true,
    build: {
      // target: 'node20',
      target: library?.target || 'modules', // modules | esnext
      modulePreload: { polyfill: !library },
      outDir: 'dist',
      assetsDir: 'assets', // 相对于 outDir
      assetsInlineLimit: 4096,
      // cssCodeSplit: true,
      // cssTarget: 'modules', // 与 target 一致
      sourcemap: true,
      lib: {
        entry: library?.entry,
        name: library?.name,
        fileName: library?.fileName,
        formats: ['es', 'cjs', 'umd'], // es | cjs | umd | iife
      },
      ssr: false,
      manifest: true,
      ssrManifest: true,
      ssrEmitAssets: false,
      // minify: 'terser',
      // terserOptions: {},
      write: true,
      emptyOutDir: true,
      copyPublicDir: true,
      reportCompressedSize: true,
      chunkSizeWarningLimit: 1024,
      // watch: {},
      rollupOptions: {
        external: [/^node:/, /^(?:fs|path|stream|constants|electron)$/],
        output: {}
      }
    },
    worker: {
      format: 'iife', // es | iife
    },
    define: {},
    resolve: {},
    optimizeDeps: {
      exclude: commonjsPackages
    },
    plugins: [
      library ? null : legacy({ polyfills: !library }),
      topLevelAwait({
        // The export name of top-level await promise for each chunk module
        promiseExportName: '__tla',
        // The function to generate import names of top-level await promise in each chunk module
        promiseImportName: i => `__tla_${i}`
      }),
      commonjsExternals({ externals: commonjsPackages })
    ]
  }

  if (command === 'serve') {
    // dev 独有配置
    return merge({}, commonConfig, {
      mode: 'development',
      server: {
        host: '0.0.0.0',
        port: 5173,
        cors: true,
        strictPort: false
      }
    })
  }

  if (isPreview) {
    merge(commonConfig, {
      preview: {
        host: '0.0.0.0',
        port: 5173,
        cors: true,
        strictPort: false
      }
    })
  }

  // build 独有配置 command === 'build'
  return merge({}, commonConfig, {
    mode: 'production',
    build: {}
  })
})
