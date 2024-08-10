const path = require('node:path')
const { pathToFileURL } = require('node:url')

const { net } = require('electron')

const electronLog = require('../preload/electron-log')
const { getProjectPath } = require('../preload/electron-path')

const { getHandlerInformation } = require('./session-protocol')

// https://developer.mozilla.org/en-US/docs/Web/API/URL
// https://developer.mozilla.org/en-US/docs/Web/API/Request
// https://developer.mozilla.org/en-US/docs/Web/API/Response
function sessionProtocolHandler(request) {
  const projectPath = getProjectPath()
  const { scheme, hostname: handlerHostname, pathname: handlerPathname, directory } = getHandlerInformation(sessionProtocolHandler)

  const { url } = request

  const { protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password } = new URL(url)

  // electronLog.info(url)
  // electronLog.info({ protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password })

  let _pathname = pathname

  if (_pathname === '/') {
    electronLog.info('handlerPathname', { url, pathname, _pathname, handlerPathname })

    _pathname = handlerPathname || 'index.html'
  }

  const servePath = path.resolve(projectPath, directory)
  const serveFilename = path.resolve(path.join(servePath, _pathname))
  const relativeFilename = path.relative(projectPath, serveFilename)

  const isSafe = !!relativeFilename && !relativeFilename.startsWith('..') && !path.isAbsolute(relativeFilename)

  if (!isSafe) {
    electronLog.info({ servePath, serveFilename, relativeFilename, directory, projectPath, _pathname, isSafe })

    return new Response(`This is a BAD Request: ${_pathname} !!!`, {
      status: 400,
      headers: { 'content-type': 'text/html' }
    })
  }

  const { href: fileUrl } = pathToFileURL(serveFilename)

  return net.fetch(fileUrl)
}

exports = module.exports = sessionProtocolHandler

exports.sessionProtocolHandler = sessionProtocolHandler
