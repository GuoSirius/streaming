const { BrowserWindow } = require('electron')

const merge = require('lodash/merge')
const isString = require('lodash/isString')

const { decode } = require('js-base64')

const electronLog = require('../preload/electron-log')
const { FALSITY_REGEXP, PROROCOL_WAKEUP_NOTIFICATION_EVENT, getAppConfig, parseQueryString } = require('../preload/electron-path')

const { IS_DEBUG } = getAppConfig()

function protocolWakeupHandler(browserWindow, deepLinkUrl, event, argv, workingDirectory, additionalData) {
  electronLog.log(!deepLinkUrl, !isString(deepLinkUrl), !(browserWindow instanceof BrowserWindow))

  if (!deepLinkUrl || !isString(deepLinkUrl) || !(browserWindow instanceof BrowserWindow)) return

  let urlInstance = null

  try {
    urlInstance = new URL(deepLinkUrl)
  } catch (error) {
    if (IS_DEBUG) electronLog.error('deepLinkUrl', deepLinkUrl, error)

    return
  }

  const { protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password } = urlInstance

  const queryString = parseQueryString(search.slice(1))

  const { isBase64, jsonDataWebBase64 } = queryString

  const needDecodeBase64 = !FALSITY_REGEXP.test(isBase64)

  let jsonDataWEBBase64 = jsonDataWebBase64

  if (needDecodeBase64 && isString(jsonDataWEBBase64)) {
    jsonDataWEBBase64 = decode(jsonDataWEBBase64)

    try {
      jsonDataWEBBase64 = JSON.parseNil(jsonDataWEBBase64)
    } catch (error) {
      // TODO
    }
  }

  merge(queryString, { needDecodeBase64, jsonDataWEBBase64 })

  // electronLog.info(deepLinkUrl)
  // electronLog.info({ protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password })

  const { webContents } = browserWindow

  electronLog.log('queryString', queryString)

  webContents.send(PROROCOL_WAKEUP_NOTIFICATION_EVENT, queryString)
}

exports = module.exports = protocolWakeupHandler

exports.protocolWakeupHandler = protocolWakeupHandler
