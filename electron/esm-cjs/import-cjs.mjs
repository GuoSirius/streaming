import url from 'node:url'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

Object.defineProperty(global, 'loadJSON', {
  enumerable: true,
  configurable: false,
  get() {
    return (filepath, importMetaUrl = import.meta.url) => {
      const regExp = /\S+.json$/gi

      if (regExp.test(filepath)) {
        const require = createRequire(importMetaUrl)

        return require(filepath)
      } else {
        throw new Error('loadJSON 的参数必须是一个json文件')
      }
    }
  }
})

Object.defineProperty(global, 'getFileName', {
  enumerable: true,
  configurable: false,
  get() {
    return (importMetaUrl = import.meta.url) => {
      return url.fileURLToPath(importMetaUrl)
    }
  }
})

Object.defineProperty(global, 'getDirName', {
  enumerable: true,
  configurable: false,
  get() {
    return (importMetaUrl = import.meta.url) => {
      return path.dirname(url.fileURLToPath(importMetaUrl))
    }
  }
})

export default require
