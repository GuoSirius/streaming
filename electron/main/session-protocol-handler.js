const electronLog = require('../preload/electron-log')

// https://developer.mozilla.org/en-US/docs/Web/API/URL
// https://developer.mozilla.org/en-US/docs/Web/API/Request
// https://developer.mozilla.org/en-US/docs/Web/API/Response
function sessionProtocolHandler(request) {
  const { url } = request

  const { protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password } = new URL(url)

  electronLog.info(url)
  electronLog.info({ protocol, host, port, hostname, origin, pathname, search, searchParams, hash, href, username, password })

  return new Response('<h1>hello, world==</h1><script src="vendors/jquery.min.js"></script><script src="/vendors==/jquery.min.js"></script>', {
    headers: { 'content-type': 'text/html' }
  })
}

exports = module.exports = sessionProtocolHandler

exports.sessionProtocolHandler = sessionProtocolHandler
