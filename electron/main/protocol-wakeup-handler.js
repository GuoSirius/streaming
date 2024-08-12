const isString = require('lodash/isString')

const electronLog = require('../preload/electron-log')
const { getAppConfig, getProjectPath } = require('../preload/electron-path')

const { IS_DEBUG } = getAppConfig()

function protocolWakeupHandler(deepLinkUrl, event, argv, workingDirectory, additionalData) {
  if (!deepLinkUrl || !isString(deepLinkUrl)) return

  let urlInstance = null

  try {
    urlInstance = new URL(deepLinkUrl)
  } catch (error) {
    if (IS_DEBUG) electronLog.error('deepLinkUrl', deepLinkUrl, error)

    return
  }

  const { protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password } = urlInstance

  electronLog.info(deepLinkUrl)
  electronLog.info({ protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password })
}

exports = module.exports = protocolWakeupHandler

exports.protocolWakeupHandler = protocolWakeupHandler
