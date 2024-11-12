const { createServer } = require('node:http')

const portfinder  = require('portfinder')

const { WebSocketServer } = require('ws')

const { DEFAULT_SERVER_PORT, DEFAULT_HEARTBEAT_INTERVAL } = require('./constant')

let timerIdForHeartbeat = 0

// https://nodejs.org/docs/latest/api/http.html#httpcreateserveroptions-requestlistener
const httpServer = createServer({
  noDelay: true,
  keepAlive: true,
  keepAliveTimeout: 5000,
  keepAliveInitialDelay: 0,
  requireHostHeader: true,
  insecureHTTPParser: false,
  joinDuplicateHeaders: false,
  rejectNonStandardBodyWrites: false,
  maxHeaderSize: 16384,
  headersTimeout: 60000,
  requestTimeout: 300000,
  connectionsCheckingInterval: 30000,
})

// https://github.com/websockets/ws/blob/master/doc/ws.md#new-websocketserveroptions-callback
const websocketServer = new WebSocketServer({
  // path: '/websocket',
  noServer: true,
  autoPong: true,
  allowSynchronousEvents: true,
})

// https://github.com/websockets/ws?tab=readme-ov-file#multiple-servers-sharing-a-single-https-server
websocketServer.on('connection', function connection(websocket, request) {
  const { socket, headers } = request
  const { remoteAddress } = socket
  const { 'x-forwarded-for': xForwardedFor = '' } = headers

  const ip = xForwardedFor.split(',')[0].trim() || remoteAddress

  websocket.isAlive = true

  websocket.on('pong', () => {
    websocket.isAlive = true
  })

  websocket.on('error', console.error)
})

timerIdForHeartbeat = setInterval(function ping() {
  websocketServer.clients.forEach(function each(websocket) {
    if (websocket.isAlive === false) return void websocket.terminate()

    websocket.isAlive = false
    websocket.ping()
  })
}, DEFAULT_HEARTBEAT_INTERVAL)

websocketServer.on('close', function close() {
  clearInterval(timerIdForHeartbeat)

  timerIdForHeartbeat = 0
})

httpServer.on('upgrade', function upgrade(request, socket, head) {
  const { url } = request

  const { pathname } = new URL(url)

  if (pathname === '/foo') {
    websocketServer.handleUpgrade(request, socket, head, function done(websocket) {
      websocketServer.emit('connection', websocket, request)
    })
  } else socket.destroy()
})

httpServer.on('request', (request, response) => {
  response.writeHead(200, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify({
    data: 'Hello World!'
  }))
})

portfinder.getPort({
  port: DEFAULT_SERVER_PORT, // minimum port
  stopPort: 65535 // maximum port
}, (error, port) => {
  if (error) {
    console.log(`暂无可用端口: ${DEFAULT_SERVER_PORT}@${error}`)

    return
  }

  httpServer.listen({
    port,
    host: '0.0.0.0',
    ipv6Only: false,
    exclusive: false,
  }, () => {
    console.log(`服务已启动，监听端口: ${port}`)
  })
})
