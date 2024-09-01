$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var getFilePath = DSW_CONSTANT.getFilePath
  var forceSecureLink = DSW_CONSTANT.forceSecureLink

  var queryString = WindowQueryString.getQueryString()

  var video = queryString.video
  var audio = queryString.audio
  var noDesktop = !FALSITY_REGEXP.test(queryString.noDesktop)

  var mediaOptions = { video: true, audio: true, noDesktop: noDesktop }

  if (lodash.isPlainObject(video)) mediaOptions.video = video
  else if (FALSITY_REGEXP.test(video)) mediaOptions.video = false
  else if (!TRUTH_REGEXP.test(video) && lodash.isString(video)) mediaOptions.video = { deviceId: video }

  if (lodash.isPlainObject(audio)) mediaOptions.audio = audio
  else if (FALSITY_REGEXP.test(audio)) mediaOptions.audio = false
  else if (!TRUTH_REGEXP.test(audio) && lodash.isString(audio)) mediaOptions.audio = { deviceId: audio }

  var needBypassCORS = queryString.needBypassCORS != null && !FALSITY_REGEXP.test(queryString.needBypassCORS)
  var useMultiThread = queryString.useMultiThread != null && !FALSITY_REGEXP.test(queryString.useMultiThread) && typeof SharedArrayBuffer !== typeof void 0

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var handshake = null
  var appInstance = null
  var ffmpegInstance = null
  var viewerJsInstance = null

  initialize()

  function initialize() {
    if (platform.name === IE_NAME) return alert('请使用 Chrome 等主流浏览器！！！')

    initializeFFMPEG()
    initializeApplication()
  }

  // 初始化 应用
  function initializeApplication() {}

  // 初始化 FFMPEG
  function initializeFFMPEG() {
    var FFmpeg = FFmpegWASM.FFmpeg
    var toBlobURL = FFmpegUtil.toBlobURL

    if (ffmpegInstance instanceof FFmpeg) return Promise.resolve(ffmpegInstance)

    var baseURL = getFilePath(true)

    var coreURL = '/ffmpeg-core.js'
    var wasmURL = '/ffmpeg-core.wasm'
    var workerURL = void 0

    baseURL += 'vendors/@ffmpeg/core'

    if (useMultiThread) {
      baseURL += '-mt'
      workerURL = baseURL + '/ffmpeg-core.worker.js'
    }

    coreURL = baseURL + coreURL
    wasmURL = baseURL + wasmURL

    if (!(ffmpegInstance instanceof FFmpeg)) {
      ffmpegInstance = new FFmpeg()

      ffmpegInstance.on('log', function(event) {
        console.log('log', event)
      })

      ffmpegInstance.on('progress', function(event) {
        console.log('progress', event)
      })
    }

    var loadConfigLists = [coreURL, wasmURL, workerURL]
    var loadConfigPromise = Promise.resolve(loadConfigLists)

    // toBlobURL is used to bypass CORS issue, urls with the same domain can be used directly.
    if (needBypassCORS) {
      var promiseLists = [toBlobURL(coreURL, 'text/javascript'), toBlobURL(wasmURL, 'application/wasm')]

      if (workerURL) promiseLists.push(toBlobURL(workerURL, 'text/javascript'))

      loadConfigPromise = Promise.all(promiseLists)
    }

    loadConfigPromise = loadConfigPromise.then(function(result) {
      coreURL = result[0]
      wasmURL = result[1]
      workerURL = result[2]

      var loadConfig = { coreURL: coreURL, wasmURL: wasmURL }

      if (workerURL) loadConfig.workerURL = workerURL

      return loadConfig
    })

    return loadConfigPromise
      .then(function(result) {
        return ffmpegInstance.load(result)
      })
      .then(function(isFirst) {
        ffmpegInstance.isFirst = isFirst

        return ffmpegInstance
      })
      .catch(function(error) {
        ffmpegInstance = null

        return Promise.reject(error)
      })
  }

  // 转码
  async function transcode(command, inputFilename, outputFilename) {
    var fetchFile = FFmpegUtil.fetchFile

    await ffmpegInstance.writeFile('input.webm', await fetchFile())
    await ffmpegInstance.exec(['-i', 'input.webm', 'output.mp4'])
    const data = await ffmpegInstance.readFile('output.mp4')

    return data
  }
})
