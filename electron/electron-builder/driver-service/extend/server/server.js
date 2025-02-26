const path = require('node:path')
const process = require('node:process')
const { createServer } = require('node:http')

const portfinder = require('portfinder')
// const { publicIp } = require('public-ip')
// const { internalIpV4Sync } = require('internal-ip')

const { v4 } = require('internal-ip')
const internalIpV4Sync = v4.sync

const { WebSocketServer } = require('ws')

const { Server } = require('socket.io')
const sockjs = require('sockjs')

const Stomp = require('stompjs')

const helmet = require('helmet')
const multer = require('multer')

const compression = require('compression')
const methodOverride = require('method-override')

const morgan = require('morgan')
const rotatingFileStream = require('rotating-file-stream')

const cors = require('cors')
const express = require('express')
const bodyParser = require('body-parser')
const cookieParser = require('cookie-parser')

const hasIn = require('lodash/hasIn')
const partial = require('lodash/partial')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

// const { internalIpV4Sync } = require('../../../../vendors/node-vendors')

const electronLog = require('./log')
const exceptionMap = require('./exception')
const { mountRoute, moduleServiceMap } = require('./route')
const { sendMessage, unifyResponseAck, createResponseAck } = require('./helper')

const { DEFAULT_SERVER_PORT, DEFAULT_HEARTBEAT_INTERVAL } = require('./constant')

let hasCreated = false

let netServer = null
let httpServer = null

let closeNetHttpServerPromise = null

async function createHTTPServer() {
  if (netServer || httpServer) await closeNetHttpServer()

  let isSockJS = false

  let timerIdForHeartbeat = 0

  /* application start */
  // https://expressjs.com/en/resources/middleware.html
  const app = express()

  app.disable('x-powered-by')

  // https://github.com/expressjs/cors?tab=readme-ov-file#configuration-options
  const CORS_OPTIONS = {
    // https://github.com/expressjs/cors?tab=readme-ov-file#configuring-cors-w-dynamic-origin
    origin: (origin, callback) => {
      origin = origin || '*'

      // SockJS 有自己内部的跨域处理，此处会有冲突
      if (isSockJS) return

      callback(null, origin)
    },
    credentials: true,
    maxAge: 1728000,
    // preflightContinue: true,
    // optionsSuccessStatus: 204,
    methods: ['POST', 'GET', 'OPTIONS', 'PUT', 'DELETE', 'PATCH', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Token'],
    exposedHeaders: ['Content-Range', 'X-Content-Range', 'Token'],
  }

  app.use(cors(CORS_OPTIONS))

  // https://github.com/expressjs/cors?tab=readme-ov-file#enabling-cors-pre-flight
  // app.options('*', cors(CORS_OPTIONS))

  // https://github.com/helmetjs/helmet?tab=readme-ov-file#helmet
  app.use(helmet())

  // https://github.com/expressjs/cookie-parser?tab=readme-ov-file#cookieparsersecret-options
  app.use(cookieParser())

  // https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparserjsonoptions
  app.use(bodyParser.json({
    type: ['application/json', '*/json'],
    inflate: true,
    strict: true,
    limit: '1024kb'
  }))

  // https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparserurlencodedoptions
  app.use(bodyParser.urlencoded({
    type: ['application/x-www-form-urlencoded', '*/x-www-form-urlencoded'],
    depth: 32,
    extended: true,
    inflate: true,
    limit: '1024kb',
    parameterLimit: 1000,
    defaultCharset: 'utf-8',
    interpretNumericEntities: true
  }))

  // https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparsertextoptions
  app.use(bodyParser.text({
    type: ['text/plain', 'text/*'],
    inflate: true,
    limit: '1024kb',
    defaultCharset: 'utf-8'
  }))

  // https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparserrawoptions
  app.use(bodyParser.raw({
    type: ['application/octet-stream', 'application/*', '*/*'],
    inflate: true,
    limit: '1024kb'
  }))

  // https://github.com/expressjs/morgan?tab=readme-ov-file#split--dual-logging
  app.use(morgan('dev', {
    skip: function (request, response) {
      const { statusCode } = request

      return statusCode < 400
    }
  }))

  // https://github.com/expressjs/morgan?tab=readme-ov-file#options
  app.use(morgan('combined', { immediate: true, stream: process.stdout }))

  // https://github.com/expressjs/compression?tab=readme-ov-file#compressionoptions
  app.use(compression({
    level: -1, // 6
    chunkSize: 16384,
    threshold: '1kb',
    filter: function shouldCompress (request, response) {
      const { headers } = request

      // don't compress responses with this request header
      if (headers['x-no-compression']) return false

      // fallback to standard filter function
      return compression.filter(request, response)
    }
  }))

  // https://github.com/expressjs/method-override?tab=readme-ov-file#methodoverridegetter-options
  app.use(methodOverride('X-HTTP-Method')) // Microsoft
  app.use(methodOverride('X-HTTP-Method-Override')) // Google/GData
  app.use(methodOverride('X-Method-Override')) // IBM

  // https://expressjs.com/en/guide/error-handling.html
  app.use((error, request, response, next) => {
    electronLog.error(error.stack)

    response.status(500).send('Something broke!')
  })

  // https://expressjs.com/en/starter/static-files.html
  app.use(express.static(path.join(__dirname, 'static')))
  app.use(express.static(path.join(__dirname, 'public')))
  app.use('/static', express.static(path.join(__dirname, 'public')))

  mountRoute(app)
  /* application end */

  // https://nodejs.org/docs/latest/api/http.html#httpcreateserveroptions-requestlistener
  httpServer = createServer({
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

  httpServer.on('close', () => {
    closeNetHttpServer()

    electronLog.log('The http.Server has closed')
  })

  /* websocket start */
  // https://github.com/websockets/ws/blob/master/doc/ws.md#new-websocketserveroptions-callback
  const websocketServer = new WebSocketServer({
    // path: '/websocket',
    noServer: true,
    autoPong: true,
    clientTracking: true,
    allowSynchronousEvents: true,
  })

  // https://github.com/websockets/ws?tab=readme-ov-file#multiple-servers-sharing-a-single-https-server
  websocketServer.on('connection', function connection(websocket, request) {
    const { socket, headers } = request
    const { remoteAddress } = socket
    const { 'x-forwarded-for': xForwardedFor = '' } = headers

    const ip = xForwardedFor.split(',')[0].trim() || remoteAddress

    electronLog.log(`IP: ${ip}`)

    websocket.isAlive = true

    websocket.on('pong', data => {
      // electronLog.log(`Pong: ${data}`)

      websocket.isAlive = true
    })

    websocket.on('ping', data => {
      // electronLog.log(`Ping: ${data}`)
    })

    websocket.on('error', error => {
      electronLog.log(`连接发生异常: ${error}`)
    })

    websocket.on('close', (code, reason) => {
      // electronLog.log(`连接已关闭: ${code}@${reason}`)
    })

    websocket.on('open', () => {
      // electronLog.log('连接已建立')
    })

    websocket.on('unexpected-response', (request, response) => {
      electronLog.log('unexpected-response', response)
    })

    websocket.on('message', (data, isBinary) => {
      if (!isBinary) {
        data = data.toString()

        try {
          data = JSON.parse(data)
        } catch (error) {
          // TODO JSON 解析异常
        }
      }

      // electronLog.log(data, isBinary)

      if (!isPlainObject(data)) {
        sendMessage(websocket, {
          code: exceptionMap.PARAMETER_TYPE_INVALID_CODE,
          message: exceptionMap.PARAMETER_TYPE_INVALID_MESSAGE,
          // errorCode: exceptionMap.PARAMETER_TYPE_INVALID_CODE,
          data: {}
        })

        return
      }

      const { module, operation, params, uniqueId, model, version } = data

      const moduleService = moduleServiceMap[module]
      const method = moduleService?.[operation]

      const responseAck = createResponseAck(data, partial(sendMessage, websocket))

      const message = `指定模块方法 ${module}@${operation} 不存在！！！`

      unifyResponseAck(method, responseAck, message, params, data, isBinary)
    })
  })

  timerIdForHeartbeat = setInterval(function ping() {
    websocketServer.clients.forEach(function each(websocket) {
      if (websocket.isAlive === false) return void websocket.terminate()

      websocket.isAlive = false
      websocket.ping()
    })
  }, DEFAULT_HEARTBEAT_INTERVAL)

  websocketServer.on('error', function error(error) {
    clearInterval(timerIdForHeartbeat)

    timerIdForHeartbeat = 0
  })

  websocketServer.on('close', function close() {
    clearInterval(timerIdForHeartbeat)

    timerIdForHeartbeat = 0
  })

  httpServer.on('upgrade', function upgrade(request, socket, head) {
    const { url } = request
    const { localAddress, localPort } = socket

    const { pathname } = new URL(url, `http://${localAddress}:${localPort}`)

    if (/^\/(ws|websocket)(\/|$)/i.test(pathname)) {
      websocketServer.handleUpgrade(request, socket, head, function done(websocket, request) {
        websocketServer.emit('connection', websocket, request)
      })
    } else socket.destroy()
  })
  /* websocket end */

  /* socket.io start */
  const socketIOServer = new Server(httpServer, {
    path: '/socket.io',
    transports: ['polling', 'websocket'],
    addTrailingSlash: false,
    upgradeTimeout: 10000,
    connectTimeout: 45000,
    pingInterval: 25000,
    pingTimeout: 20000,
    allowEIO3: false,
    allowUpgrades: true,
    maxHttpBufferSize: 1e10,
  })

  socketIOServer.on('connection', socket => {
    // electronLog.log(socket)
  })

  socketIOServer.on('new_namespace', namespace => {
    // TODO
  })
  /* socket.io end */

  /* SockJS start */
  const sockjsServer = sockjs.createServer({
    // sockjs_url: 'https://cdn.jsdelivr.net/npm/sockjs-client@1/dist/sockjs.min.js',
    prefix: '/sockjs',
    transports: [
      // 'websocket',
      'xhr-polling',
      'iframe-xhr-polling',
      'xhr-streaming',
      'jsonp-polling',
      // 'xdr-polling',
      // 'xdr-streaming',
      'eventsource',
      'iframe-eventsource',
      'htmlfile',
      'iframe-htmlfile',
    ],
    response_limit: 1024 * 128,
    heartbeat_delay: 25000,
    disconnect_delay: 5000,
    websocket: true,
    jsessionid: true,
    disable_cors: false,
    // log: electronLog.log,
  })

  sockjsServer.on('connection', function(connection) {
    const { write } = connection

    // https://github.com/sockjs/sockjs-node?tab=readme-ov-file#connection-instance
    if (!hasIn(connection, 'send')) connection.send = write

    const stompClient = Stomp.over(connection)

    stompClient.debug = null

    stompClient.connect({}, frame => {
      // electronLog.log('connection@sockjsServer', frame)
    })

    if (isFunction(connection.onopen)) connection.onopen()

    connection.on('data', function(message) {
      // electronLog.log('message===', message)

      // 直接发送数据
      // connection.write(message)

      // 通过 stomp 协议发送数据
      stompClient.send('xxx', {}, '123456789===')

      // TODO 服务端没必要 处理这个逻辑
      if (isFunction(connection.onmessage)) connection.onmessage({ data: message })
    })

    connection.on('close', function() {
      // electronLog.log('The connection is closed')

      stompClient.disconnect()
    })
  })

  sockjsServer.installHandlers(httpServer)
  /* SockJS end */

  httpServer.on('request', (request, response) => {
    const { pathname } = request

    isSockJS = /^\/sockjs\/.+$/.test(pathname)

    // response.writeHead(200, { 'Content-Type': 'application/json' })
    // response.end(JSON.stringify({
    //   data: 'Hello World!'
    // }))
  })

  httpServer.on('request', app)

  // portfinder.getPort({
  //   port: DEFAULT_SERVER_PORT, // minimum port
  //   stopPort: 65535 // maximum port
  // }, (error, port) => {})
  try {
    const port = await portfinder.getPortPromise({ port: DEFAULT_SERVER_PORT, stopPort: 65535 })

    const internalIPV4 = internalIpV4Sync() || '127.0.0.1'

    netServer = httpServer.listen({
      port,
      host: '0.0.0.0',
      ipv6Only: false,
      exclusive: false,
    }, () => {
      electronLog.log(`服务已启动，服务地址: ${internalIPV4}:${port}`)
    })
  } catch (error) {
    electronLog.log(`暂无可用端口: ${DEFAULT_SERVER_PORT}@${error}`)
  }

  if (!netServer) {
    electronLog.log('The net.Server is unavailable')

    await closeNetHttpServer()
  }

  if (hasCreated) return httpServer

  // https://expressjs.com/en/advanced/healthcheck-graceful-shutdown.html
  process.on('SIGTERM', () => {
    electronLog.log('SIGTERM signal received: closing HTTP server')

    if (!netServer) return

    netServer.close(() => {
      closeNetHttpServer()

      electronLog.log('The net.Server is shutting down')
    })
  })

  process.on('beforeExit', code => {
    electronLog.log('Process beforeExit event with code: ', code)
  })

  process.on('exit', code => {
    electronLog.log('Process exit event with code: ', code)
  })

  process.on('disconnect', () => {
    electronLog.log('Process disconnect')
  })

  return httpServer
}

function closeNetHttpServer() {
  if (closeNetHttpServerPromise) return closeNetHttpServerPromise

  closeNetHttpServerPromise = new Promise((resolve, reject) => {
    electronLog.log('The net(http).Server is shutting down')

    function handler() {
      netServer = null
      httpServer = null

      resolve()

      electronLog.log('The net(http).Server is closed successfully')
    }

    if (isFunction(httpServer?.close)) httpServer.close(handler)
    else if (isFunction(netServer?.close)) netServer.close(handler)
    else handler()
  })

  closeNetHttpServerPromise = closeNetHttpServerPromise.finally(() => {
    closeNetHttpServerPromise = null
  })

  return closeNetHttpServerPromise
}

exports = module.exports = createHTTPServer

exports.createHTTPServer = createHTTPServer

exports.closeNetHttpServer = closeNetHttpServer
