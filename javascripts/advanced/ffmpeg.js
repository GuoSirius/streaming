$(function() {
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var getFilePath = DSW_CONSTANT.getFilePath
  var forceSecureLink = DSW_CONSTANT.forceSecureLink

  // 私有常量定义 start
  var SUCCESS_CODE = 0
  var TIMEOUT_CODE = 1

  var COMMAND_SPLIT_REGEXP = /\s+\\+[rn]\s+|\r+|\n+/

  var NONE_AUDIO_DEVICE_ID = 'none-audio-device-id-' + nanoid()
  var DEFAULT_AUDIO_DEVICE_ID = 'default-audio-device-id-' + nanoid()
  var DEFAULT_AUDIO_SOURCE_LISTS = [
    { label: '无音频源', deviceId: NONE_AUDIO_DEVICE_ID, value: NONE_AUDIO_DEVICE_ID },
    { label: '默认音频源', deviceId: DEFAULT_AUDIO_DEVICE_ID, value: DEFAULT_AUDIO_DEVICE_ID },
  ]

  var DESKTOP_DEVICE_ID_REGEXP = /\s*desktop(?:\s*-+\s*(.*?))?\s*$/i

  var NONE_VIDEO_DEVICE_ID = 'none-video-device-id-' + nanoid()
  var DEFAULT_VIDEO_DEVICE_ID = 'default-video-device-id-' + nanoid()
  var DESKTOP_VIDEO_DEVICE_ID = 'desktop-video-device-id-' + nanoid()
  var DEFAULT_VIDEO_SOURCE_LISTS = [
    { label: '无视频源', deviceId: NONE_VIDEO_DEVICE_ID, value: NONE_VIDEO_DEVICE_ID },
    { label: '默认视频源', deviceId: DEFAULT_VIDEO_DEVICE_ID, value: DEFAULT_VIDEO_DEVICE_ID },
    { label: '桌面视频源', deviceId: DESKTOP_VIDEO_DEVICE_ID, value: DESKTOP_VIDEO_DEVICE_ID }
  ]
  // 私有常量定义 end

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

  var FFmpeg = FFmpegWASM.FFmpeg
  var toBlobURL = FFmpegUtil.toBlobURL
  var fetchFile = FFmpegUtil.fetchFile

  var handshake = null
  var appInstance = null
  var ffmpegInstance = null
  var viewerJsInstance = null

  var initializeFFMPEGPromise = null

  var $document = $(document)
  var $app = $('#app')

  var appDom = $app.get(0)

  initialize()

  function initialize() {
    if (platform.name === IE_NAME) return alert('请使用 Chrome 等主流浏览器！！！')

    if (forceSecureLink()) return

    initializeFFMPEG()
    initializeApplication()

    screenfull.on('change', function(e) {
      if (appInstance) appInstance.isFullscreen = !!screenfull.isFullscreen
    })

    if (fullscreen) fullScreen()

    WindowQueryString.registerBeforeUnload(function(e) {
      terminateTask()
    }, false)
  }

  // 初始化 应用
  function initializeApplication() {
    if (appInstance instanceof Vue) return appInstance

    appInstance = new Vue({
      el: '#app',
      data: function() {
        return {
          random: Date.now(),
          isFullscreen: false,

          formModel: {
            videoDeviceId: '',
            audioDeviceId: '',
            ffmpegCommand: '',
            inputLists: [{ filename: nanoid(), url: '' }],
            outputFilename: nanoid()
          },

          formRules: {},

          logLists: [],
          progressLists: [],

          videoSourceLists: [],
          audioSourceLists: [],

          enableAutoScroll: true
        }
      },
      computed: {
        canOperate: function() {
          var random = this.random

          return ffmpegInstance instanceof FFmpeg
        },
        finalFFMPEGCommand: function () {
          return this.formModel.ffmpegCommand
        },
        fullscreenText: function() {
          var isFullscreen = this.isFullscreen

          return isFullscreen ? '退出全屏' : '开启全屏'
        }
      },
      methods: {
        executeHandler: function() {}
      }
    })

    if (isDebugging) window.appInstance = appInstance

    return appInstance
  }

  // 初始化 FFMPEG
  function initializeFFMPEG() {
    if (initializeFFMPEGPromise) return initializeFFMPEGPromise

    initializeFFMPEGPromise = new Promise(function(resolve, reject) {
      if (ffmpegInstance instanceof FFmpeg) return resolve(ffmpegInstance)

      var _ffmpegInstance = null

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

      var loadConfigLists = [coreURL, wasmURL, workerURL]
      var loadConfigPromise = Promise.resolve(loadConfigLists)

      // toBlobURL is used to bypass CORS issue, urls with the same domain can be used directly.
      if (needBypassCORS) {
        loadConfigLists = [toBlobURL(coreURL, 'text/javascript'), toBlobURL(wasmURL, 'application/wasm')]

        if (workerURL) loadConfigLists.push(toBlobURL(workerURL, 'text/javascript'))

        loadConfigPromise = Promise.all(loadConfigLists)
      }

      loadConfigPromise = loadConfigPromise.then(function(result) {
        coreURL = result[0]
        wasmURL = result[1]
        workerURL = result[2]

        var loadConfig = { coreURL: coreURL, wasmURL: wasmURL }

        if (workerURL) loadConfig.workerURL = workerURL

        return loadConfig
      })

      _ffmpegInstance = new FFmpeg()

      _ffmpegInstance.on('log', function(event) {
        if (consolelog) console.log('log', event)

        updateLogLists(event)
      })

      _ffmpegInstance.on('progress', function(event) {
        if (consolelog) console.log('progress', event)

        updateProgressLists(event)
      })

      loadConfigPromise = loadConfigPromise
        .then(function(result) {
          return _ffmpegInstance.load(result)
        })
        .then(function(isFirst) {
          _ffmpegInstance.isFirst = isFirst

          updateFFMPEGInstance(_ffmpegInstance)

          return _ffmpegInstance
        })
        .catch(function(error) {
          _ffmpegInstance = null

          updateFFMPEGInstance(_ffmpegInstance)

          return Promise.reject(error)
        })

      resolve(loadConfigPromise)
    })

    return initializeFFMPEGPromise
  }

  // 更新 FFMPEG 实例
  function updateFFMPEGInstance(clientInstance) {
    if (clientInstance === void 0) clientInstance = ffmpegInstance
    else if (!(clientInstance instanceof FFmpeg)) clientInstance = null

    ffmpegInstance = clientInstance

    if (appInstance) appInstance.random = Date.now()

    if (isDebugging) window.ffmpegInstance = ffmpegInstance
  }

  // 转码
  async function transcode(command, inputFilename, outputFilename) {
    const _ffmpegInstance = await initializeFFMPEG()

    // const isSuccess = await _ffmpegInstance.writeFile('input.webm', await fetchFile())
    if (inputFilename) {
      const isSuccess = await _ffmpegInstance.writeFile('input.webm', fetchFile(inputFilename))
    }

    // const errorCode = await _ffmpegInstance.exec(['-i', 'input.webm', 'output.mp4'])
    const errorCode = await _ffmpegInstance.exec(command)

    // Uint8Array | string
    const result = await _ffmpegInstance.readFile('output.mp4')

    return result
  }

  // 终止 任务
  function terminateTask() {
    initializeFFMPEGPromise = null

    if (ffmpegInstance instanceof FFmpeg) ffmpegInstance.terminate()

    updateFFMPEGInstance(null)
  }

  // 更新 日志 列表
  function updateLogLists(event, app) {
    app = appInstance || app
  }

  // 更新 进度 列表
  function updateProgressLists(event, app) {
    app = appInstance || app
  }

  // 刷新
  function refresh() {
    window.location.reload()
  }

  // 全屏
  function fullScreen() {
    var _appDom = appDom

    if (appInstance && appInstance.$el) _appDom = appInstance.$el

    _appDom = document.documentElement || document.body || _appDom

    if (!screenfull.isEnabled || !_appDom) return

    if (screenfull.isFullscreen) screenfull.exit()
    else screenfull.request(_appDom)
  }

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  DSW_HANDSHAKE_MODEL.transcode = transcode
  DSW_HANDSHAKE_MODEL.terminateTask = terminateTask
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  // postmate-iframe end
})
