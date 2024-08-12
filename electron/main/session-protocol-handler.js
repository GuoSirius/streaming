const path = require('node:path')
const { pathToFileURL } = require('node:url')

const fsExtra = require('fs-extra')

const { net, session } = require('electron')

const electronLog = require('../preload/electron-log')
const { getAppConfig, getProjectPath } = require('../preload/electron-path')

const { getSessionProtocolHandlerInformation } = require('./session-protocol')

const { IS_DEBUG, IS_HISTORY_MODE, IS_SINGLE_PAGE_APPLICATION } = getAppConfig()

// https://developer.mozilla.org/en-US/docs/Web/API/URL
// https://developer.mozilla.org/en-US/docs/Web/API/Request
// https://developer.mozilla.org/en-US/docs/Web/API/Response
function sessionProtocolHandler(request) {
  const projectPath = getProjectPath()
  const { scheme, hostname: handlerHostname, pathname: handlerPathname, directory, partition } = getSessionProtocolHandlerInformation(sessionProtocolHandler)

  const { url } = request

  const { protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password } = new URL(url)

  // electronLog.info(url)
  // electronLog.info({ protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password })

  let _pathname = pathname

  if (_pathname === '/') {
    if (IS_DEBUG) electronLog.info('handlerPathname', { url, pathname, _pathname, handlerPathname })

    _pathname = handlerPathname || 'index.html'
  }

  const servePath = path.resolve(projectPath, directory)

  let serveFilename = path.resolve(path.join(servePath, _pathname))
  let relativeFilename = path.relative(projectPath, serveFilename)

  function handler() {
    const isSafe = !!relativeFilename && !relativeFilename.startsWith('..') && !path.isAbsolute(relativeFilename)

    if (isSafe) return

    electronLog.info('unsafe', { servePath, serveFilename, relativeFilename, directory, projectPath, _pathname, isSafe })

    return new Response(`This is a BAD Request: ${_pathname} !!!`, {
      status: 400,
      headers: { 'content-type': 'text/html' }
    })
  }

  let response = handler()

  if (response) return response

  if (!fsExtra.existsSync(serveFilename)) {
    if (IS_HISTORY_MODE && IS_SINGLE_PAGE_APPLICATION) {
      _pathname = handlerPathname || 'index.html'

      serveFilename = path.resolve(path.join(servePath, _pathname))
      relativeFilename = path.relative(projectPath, serveFilename)

      response = handler()

      if (response) return response
    } else {
      if (IS_DEBUG) electronLog.info('notFound', { servePath, serveFilename, relativeFilename, directory, projectPath, _pathname })

      return new Response(`NOT FOUND: ${_pathname} !!!`, {
        status: 404,
        headers: { 'content-type': 'text/html' }
      })
    }
  }

  const { href: fileUrl } = pathToFileURL(serveFilename)

  const sessionInstance = partition ? session.fromPartition(partition) : session.defaultSession
  const fetch = sessionInstance?.fetch || net.fetch

  return fetch(fileUrl).catch(error => {
    if (IS_DEBUG) electronLog.log('fileUrl', { error, fileUrl, servePath, serveFilename, relativeFilename, directory, projectPath, _pathname })

    return Promise.reject(error)
  })
}

exports = module.exports = sessionProtocolHandler

exports.sessionProtocolHandler = sessionProtocolHandler
