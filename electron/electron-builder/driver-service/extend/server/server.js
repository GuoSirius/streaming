const path = require('node:path')
const process = require('node:process')
const { createServer } = require('node:http')

// const publicIP = require('public-ip')
// const internalIP = require('internal-ip')
const portfinder  = require('portfinder')

const { WebSocketServer } = require('ws')

const { Server } = require('socket.io')
const sockjs = require('sockjs')

const Stomp = require('stompjs')

const helmet = require('helmet')
const multer  = require('multer')

const compression   = require('compression')
const methodOverride = require('method-override')

const morgan = require('morgan')
const rotatingFileStream = require('rotating-file-stream')

const cors = require('cors')
const express = require('express')
const bodyParser = require('body-parser')
const cookieParser = require('cookie-parser')

const merge = require('lodash/merge')
const hasIn = require('lodash/hasIn')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')
const isInteger = require('lodash/isInteger')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')
const isPlainObject = require('lodash/isPlainObject')

const { publicIpv4, internalIpV4Sync } = require('../../../../vendors/node-vendors')

const exceptionMap = require('./exception')
const { sendMessage } = require('./helper')
const { mountRoute, moduleServiceMap } = require('./route')

const { DEFAULT_SERVER_PORT, DEFAULT_HEARTBEAT_INTERVAL } = require('./constant')

let server = null

let timerIdForHeartbeat = 0

let isSockJS = false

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

// https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparserrawoptions
app.use(bodyParser.raw({
  type: 'application/octet-stream',
  inflate: true,
  limit: '1024kb'
}))

// https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparsertextoptions
app.use(bodyParser.text({
  type: 'text/plain',
  inflate: true,
  limit: '1024kb',
  defaultCharset: 'utf-8'
}))

// https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparserjsonoptions
app.use(bodyParser.json({
  type: 'application/json',
  inflate: true,
  strict: true,
  limit: '1024kb'
}))

// https://github.com/expressjs/body-parser?tab=readme-ov-file#bodyparserurlencodedoptions
app.use(bodyParser.urlencoded({
  type: 'application/x-www-form-urlencoded',
  depth: 32,
  extended: true,
  inflate: true,
  limit: '1024kb',
  parameterLimit: 1000,
  defaultCharset: 'utf-8',
  interpretNumericEntities: true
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
  console.error(error.stack)

  response.status(500).send('Something broke!')
})

// https://expressjs.com/en/starter/static-files.html
app.use(express.static(path.join(__dirname, 'static')))
app.use(express.static(path.join(__dirname, 'public')))
app.use('/static', express.static(path.join(__dirname, 'public')))

mountRoute(app)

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
  clientTracking: true,
  allowSynchronousEvents: true,
})

// https://github.com/websockets/ws?tab=readme-ov-file#multiple-servers-sharing-a-single-https-server
websocketServer.on('connection', function connection(websocket, request) {
  const { socket, headers } = request
  const { remoteAddress } = socket
  const { 'x-forwarded-for': xForwardedFor = '' } = headers

  const ip = xForwardedFor.split(',')[0].trim() || remoteAddress

  console.log(`IP: ${ip}`)

  websocket.isAlive = true

  websocket.on('pong', data => {
    // console.log(`Pong: ${data}`)

    websocket.isAlive = true
  })

  websocket.on('ping', data => {
    console.log(`Ping: ${data}`)
  })

  websocket.on('error', error => {
    console.log(`连接发生异常: ${error}`)
  })

  websocket.on('close', (code, reason) => {
    console.log(`连接已关闭: ${code}@${reason}`)
  })

  websocket.on('open', () => {
    console.log('连接已建立')
  })

  websocket.on('unexpected-response', (request, response) => {
    console.log('unexpected-response', response)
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

    console.log(data, isBinary)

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

    function responseAck(result) {
      result = result == null ? {} : result

      if (!isPlainObject(result)) return sendMessage(websocket, result)

      result = merge({
        code: exceptionMap.SUCCESS_CODE,
        // message: exceptionMap.SUCCESS_MESSAGE,
        // errorCode: exceptionMap.SUCCESS_CODE,
        data: {}
      }, result, { module, operation, params, uniqueId, model, version })

      const { code, message } = result

      const _message = message ?? exceptionMap[code] ?? ''

      result.message = _message

      return sendMessage(websocket, result)
    }

    responseAck.json = function(data, code, message) {
      let result = { data }

      if (isBoolean(code)) {
        if (code) code = exceptionMap.SUCCESS_CODE
        else code = exceptionMap.FAILURE_CODE
      } else if (isString(code)) {
        if (isPlainObject(message)) message = merge({ message: code }, message)
        else if (!isString(message)) message = code
      }

      if (isInteger(code)) code = { code }
      else if (!isPlainObject(code)) code = void 0

      if (isString(message)) message = { message }
      else if (!isPlainObject(message)) message = void 0

      result = merge({}, code, message, result)

      return responseAck(result)
    }

    if (!isFunction(method)) {
      const message = `指定模块方法 ${module}@${operation} 不存在！！！`

      console.log(message)

      responseAck(true)
      responseAck([1, 2, 3])
      responseAck({ code: exceptionMap.MODULE_METHOD_NOT_EXIST_CODE, message })

      return
    }

    try {
      method(responseAck, params, data, isBinary)
    } catch (error) {
      console.log(error)
    }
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
  console.log(socket)
})

socketIOServer.on('new_namespace', namespace => {
  // TODO
})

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
  // log: console.log,
})

sockjsServer.on('connection', function(connection) {
  const { write } = connection

  // https://github.com/sockjs/sockjs-node?tab=readme-ov-file#connection-instance
  if (!hasIn(connection, 'send')) connection.send = write

  const stompClient = Stomp.over(connection)

  stompClient.debug = null

  stompClient.connect({}, frame => {
    console.log('connection@sockjsServer', frame)
  })

  if (isFunction(connection.onopen)) connection.onopen()

  connection.on('data', function(message) {
    console.log('message===', message)

    // 直接发送数据
    // connection.write(message)

    // 通过 stomp 协议发送数据
    stompClient.send('xxx', {}, '123456789===')

    // TODO 服务端没必要 处理这个逻辑
    if (isFunction(connection.onmessage)) connection.onmessage({ data: message })
  })

  connection.on('close', function() {
    console.log('The connection is closed')

    stompClient.disconnect()
  })
})

sockjsServer.installHandlers(httpServer)

httpServer.on('request', (request, response) => {
  const { pathname } = request

  isSockJS = /^\/sockjs\/.+$/.test(pathname)

  // response.writeHead(200, { 'Content-Type': 'application/json' })
  // response.end(JSON.stringify({
  //   data: 'Hello World!'
  // }))
})

httpServer.on('request', app)

portfinder.getPort({
  port: DEFAULT_SERVER_PORT, // minimum port
  stopPort: 65535 // maximum port
}, (error, port) => {
  if (error) {
    console.log(`暂无可用端口: ${DEFAULT_SERVER_PORT}@${error}`)

    return
  }

  const internalIPV4 = internalIpV4Sync() || '127.0.0.1'

  server = httpServer.listen({
    port,
    host: '0.0.0.0',
    ipv6Only: false,
    exclusive: false,
  }, () => {
    console.log(`服务已启动，服务地址: ${internalIPV4}:${port}`)
  })
})

// https://expressjs.com/en/advanced/healthcheck-graceful-shutdown.html
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server')

  if (!server) return

  server.close(() => {
    console.log('HTTP server closed')
  })
})

process.on('beforeExit', code => {
  console.log('Process beforeExit event with code: ', code)
})

process.on('exit', code => {
  console.log('Process exit event with code: ', code)
})

process.on('disconnect', () => {
  console.log('Process disconnect')
})
