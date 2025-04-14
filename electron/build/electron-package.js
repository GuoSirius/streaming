const path = require('node:path')

const gracefulFS = require('graceful-fs')

const merge = require('lodash/merge')
const cloneDeep = require('lodash/cloneDeep')

const semver = require('semver')

const { copyFileSync } = require('../vendors/node-vendors')
const { loadYAML, updateYAML } = require('../preload/node-utils')

const package = require('../../package.json')

const APP_CONFIG = process.env.APP_CONFIG

const BUILD_CONFIG = process.env.BUILD_CONFIG || 'default'
const RELEASE_TYPE = process.env.RELEASE_TYPE || 'patch'

const sourceFilename = path.resolve(__dirname, '../../package.json')
const destinationFilename = path.resolve(__dirname, '../../package-latest.json')

const versionConfigFilename = path.resolve(__dirname, `../electron-builder/${BUILD_CONFIG}/config.yaml`)
const versionConfig = loadYAML(versionConfigFilename)

const VERSION_CHANGED_KEY = Symbol.for(BUILD_CONFIG)

let hasBackup = false
let hasRecovered = false

function updateVersion() {
  let version = String(versionConfig.version ?? '')

  version = semver.clean(version) ?? version

  if (!semver.valid(version)) version = package.version || ''

  version = semver.clean(version) ?? version

  if (semver.valid(version)) version = semver.inc(version, RELEASE_TYPE) ?? version
  else version = '1.0.0'

  if (versionConfig.version !== version) versionConfig[VERSION_CHANGED_KEY] = true

  versionConfig.version = version

  return version
}

function demandLoadDependencies() {
  if (hasBackup) return

  hasBackup = true
  hasRecovered = false

  updateVersion()

  copyFileSync(sourceFilename, destinationFilename, { overwrite: true })

  const clonedPackage = cloneDeep(package)

  merge(clonedPackage, versionConfig)

  delete clonedPackage.engines
  // delete clonedPackage.dependencies
  delete clonedPackage.devDependencies
  delete clonedPackage[VERSION_CHANGED_KEY]

  if (versionConfig.keywords) clonedPackage.keywords = versionConfig.keywords

  clonedPackage.customElectronEnvironment = {
    APP_CONFIG: APP_CONFIG,
    BUILD_CONFIG: BUILD_CONFIG,
    RELEASE_TYPE: RELEASE_TYPE
  }

  gracefulFS.writeFileSync(sourceFilename, JSON.stringify(clonedPackage))
}

function recoverDependencies(isSuccess = true) {
  if (hasRecovered) return

  hasBackup = false
  hasRecovered = true

  if (isSuccess && versionConfig[VERSION_CHANGED_KEY]) {
    // updateVersion()

    delete versionConfig[VERSION_CHANGED_KEY]

    updateYAML(versionConfigFilename, versionConfig)
  }

  copyFileSync(destinationFilename, sourceFilename, { overwrite: true })
}

exports.APP_CONFIG = APP_CONFIG
exports.BUILD_CONFIG = BUILD_CONFIG
exports.RELEASE_TYPE = RELEASE_TYPE
exports.VERSION_CHANGED_KEY = VERSION_CHANGED_KEY

exports.versionConfig = versionConfig

exports.updateVersion = updateVersion
exports.recoverDependencies = recoverDependencies
exports.demandLoadDependencies = demandLoadDependencies
