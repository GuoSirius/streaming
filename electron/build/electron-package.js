const path = require('node:path')

const gracefulFS = require('graceful-fs')

const merge = require('lodash/merge')
const cloneDeep = require('lodash/cloneDeep')

const semver = require('semver')

const { copyFileSync } = require('../vendors/node-vendors')
const { loadYAML, updateYAML } = require('../preload/node-utils')

const package = require('../../package.json')

const BUILD_CONFIG = process.env.BUILD_CONFIG || 'default'
const RELEASE_TYPE = process.env.RELEASE_TYPE || 'patch'

const sourceFilename = path.resolve(__dirname, '../../package.json')
const destinationFilename = path.resolve(__dirname, '../../package-latest.json')

const versionConfigFilename = path.resolve(__dirname, `../electron-builder/${BUILD_CONFIG}/config.yaml`)
const versionConfig = loadYAML(versionConfigFilename)

let hasBackup = false
let hasRecovered = false

function updateVersion() {
  let version = String(versionConfig.version ?? '')

  version = semver.clean(version) ?? version

  if (!semver.valid(version)) version = package.version || ''

  version = semver.clean(version) ?? version

  if (semver.valid(version)) version = semver.inc(version, RELEASE_TYPE) ?? version
  else version = '1.0.0'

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
  delete clonedPackage.devDependencies

  if (versionConfig.keywords) clonedPackage.keywords = versionConfig.keywords

  gracefulFS.writeFileSync(sourceFilename, JSON.stringify(clonedPackage))
}

function recoverDependencies(isSuccess = true) {
  if (hasRecovered) return

  hasBackup = false
  hasRecovered = true

  if (isSuccess) {
    // updateVersion()

    updateYAML(versionConfigFilename, versionConfig)
  }

  copyFileSync(destinationFilename, sourceFilename, { overwrite: true })
}

exports.updateVersion = updateVersion
exports.recoverDependencies = recoverDependencies
exports.demandLoadDependencies = demandLoadDependencies
