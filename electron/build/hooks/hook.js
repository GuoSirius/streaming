const path = require('path')

const fsExtra = require('fs-extra')

const mergeWith = require('lodash/mergeWith')
const isFunction = require('lodash/isFunction')

const { BUILD_CONFIG } = require('../electron-package')

// 发布版本类型
const VALID_RELEASE_TYPE_LISTS = ['major', 'premajor', 'minor', 'preminor', 'patch', 'prepatch', 'prerelease']

// 记录执行环境
function logContext(context = {}, runPhase = Date.now().toString(36)) {
  const contextPathname = path.resolve(__dirname, `./${BUILD_CONFIG}/hooks`)

  fsExtra.ensureDirSync(contextPathname)

  const contextString = JSON.stringifyCycle(context)

  fsExtra.writeFileSync(`${contextPathname}/${runPhase}.json`, contextString)

  return contextString
}

// 合并策略
function _mergeWith(...rest) {
  return mergeWith(...rest, (destValue, srcValue, key, dest, source, stack) => {
    // 当 目标值 是 函数 类型时，使用原始值
    if (isFunction(destValue)) return destValue
  })
}

// 更新 package.json
function updatePackage() {
  // TODO
}

// 更新 版本号
function updateVersion () {
  // TODO
}

exports = module.exports = logContext
exports.logContext = logContext

exports.mergeWith = _mergeWith

exports.updatePackage = updatePackage
exports.updateVersion = updateVersion
