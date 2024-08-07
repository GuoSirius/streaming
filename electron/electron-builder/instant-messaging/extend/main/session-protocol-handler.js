const electronLog = require('../../../../preload/electron-log')

function sessionProtocolHandler(request) {
  electronLog.info(request)
  electronLog.info(request.url)

  return new Response('<h1>hello, world</h1>', {
    headers: { 'content-type': 'text/html' }
  })
}

exports = module.exports = sessionProtocolHandler

exports.sessionProtocolHandler = sessionProtocolHandler
