$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = WindowQueryString.getQueryString()

  var src = queryString.playSrc || queryString.src
  var type = queryString.mimeType || queryString.type
  var mode = queryString.mode || 'normal'
  var theme = queryString.theme || 'blue'
  var timeout = +queryString.timeout || 0
  var nmediaId = queryString.nmediaId || 0
  var querySite = +queryString.querySite || 3
  var preferredPath = +queryString.preferredPath

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var websocketUrl = queryString.websocketUrl
  var stunService = queryString.stunService
  var turnService = queryString.turnService

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var webrtcReport = queryString.webrtcReport != null && !FALSITY_REGEXP.test(queryString.webrtcReport)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay)
  var controls = queryString.controls == null ? 'isAlive' : !!FALSITY_REGEXP.test(queryString.controls)

  // device3--38 2022-08-25 16:41:28 2022-08-25 16:42:09
  startDatetime = dayjs(startDatetime) // 2022-08-25 16:41:54
  endDatetime = dayjs(endDatetime) // 2022-08-25 16:42:19

  var deltaDatetime = endDatetime.diff(startDatetime, 'second') || 0
  var totalDuration = formatDuration(deltaDatetime, 'second')

  var isValidDatetime = startDatetime.isValid() && endDatetime.isValid()
  var startTime = isValidDatetime ? startDatetime.format() : ''
  var endTime = isValidDatetime ? endDatetime.format() : ''

  var isPlayback = isValidDatetime
  var isLiving = !isPlayback && !!websocketUrl
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var $app = $('#app')
  var $kmAppContainer = null

  var $kmediaVideo = null
  var kmediaInstance = null

  var isPlaying = false
  var hasHiddenTab = false
  var isAbruptChange = false
  var previousDeltaTime = -1

  type = type || (isPlayback ? 'nonLiveStreaming' : (isLiving ? 'liveStreaming' : 'file'))

  var config = {
    selector: '#app',
    mediaUrl: src,
    muted: muted || autoplay,
    autoplay: autoplay,
    playType: type, // hls flv file liveStreaming nonLiveStreaming
    mediaType: 'video', // video audio
    hideControlsBar: controls, // true false isAlive
    videoFit: 'auto', // auto cover horizontally vertically
    // loading: 'rotate', // rotate fleet shrink
    loading: {
      beforeStream: '码流拉取中……',
      beforePicture: '视频加载中……',
      timeout: '视频加载已超时'
    },
    restore: true, // boolean number
    theme: theme, // red blue yellow color
    timeout: timeout,
    webrtcReport: webrtcReport,
    constraintConvert: false,
    progressDisplayTime: true,
    // play stop volume timings requestFullscreen playbackRate loop screenSplit imgControl snapshot backward forward
    // multiShot record digitalZoom ptz videoClip videoRecorder rewind fastForward drawArea definition
    // tools: { slotLeft: [], slotCenter: [], slotRight: [] },
    tools: ['play', 'stop', 'volume', 'timings', 'requestFullscreen', 'playbackRate', 'loop', 'screenSplit', 'imgControl', 'snapshot', 'backward', 'forward', 'multiShot', 'record', 'digitalZoom', 'ptz', 'videoClip', 'videoRecorder', 'rewind', 'fastForward', 'drawArea', 'definition'],
    mediaInfo: {
      flv: {
        mediaUrl: src,
        // mseDiff: 0
      },
      file: {
        mode: mode, // normal merge
        videoUrls: [
          { url: src, duration: deltaDatetime }
        ]
      },
      liveStreaming: {
        devId: src,
        websocketUrl: websocketUrl,
        stunService: stunService,
        turnService: turnService,
        callerIdList: [],
        preferredPath: preferredPath,
        nmediaId: nmediaId, // 110 110/119/120
        definition: 'sd' // hd sd ld
      },
      nonLiveStreaming: {
        devId: src,
        startTime: startTime, // 2022-10-09 09:41:00
        endTime: endTime, // 2022-10-09 09:42:00
        websocketUrl: websocketUrl,
        stunService: stunService,
        turnService: turnService,
        nmediaId: nmediaId, // 110 110/119/120
        querySite: querySite // 1 2 3 4
      }
    },
    serviceUrl: '',
    fileEncrypt: '', // aes128
  }

  initializeKMediaPlayer()

  function initializeKMediaPlayer() {
    var preCreated = !src

    window.Kservice = { websocketUrl: websocketUrl, stunService: stunService, turnService: turnService }

    KMedia.debug = consolelog

    kmediaInstance = new KMedia(config, preCreated)
    window.kmediaInstance = kmediaInstance

    // 在切换 src 播放资源的时候会被重新加载
    kmediaInstance.onload(function() {
      try {
        if (autoplay) play()

        kmediaInstance.unlockControl()
      } catch (error) {
        // TODO 调用异常
      }
    })

    // 只会在初次加载结束后触发一次，后续切换资源不会触发
    kmediaInstance.mounted(function() {
      $kmediaVideo = $app.find('video')
      $kmAppContainer = $app.children('.km-app-container')

      if (fullscreen) fullscreenHandler()

      $kmAppContainer.on('click', function(e) {
        var $target = $(e.target)

        if ($target.is('.km-player-wrapper, .km-media-player')) return

        e.stopPropagation()
      })
    })

    kmediaInstance.durationChange(function() {
      emitCurrentProgress()
    })

    kmediaInstance.onPlay(function() {
      isPlaying = true
      $kmediaVideo = $app.find('video')

      // mutePlayer(muted)
      startFaceTrack($kmediaVideo)
    })

    kmediaInstance.onPause(function() {
      isPlaying = hasHiddenTab
      stopFaceTrack()
    })

    kmediaInstance.ended(function() {
      isPlaying = false
      stopFaceTrack()
    })

    kmediaInstance.error(function(error) {
      isPlaying = false
      stopFaceTrack()
    })

    kmediaInstance.on('play', function() {
      isPlaying = true
      $kmediaVideo = $app.find('video')

      // mutePlayer(muted)
      startFaceTrack($kmediaVideo)
    })

    kmediaInstance.on('pause', function() {
      isPlaying = hasHiddenTab
      stopFaceTrack()
    })

    kmediaInstance.on('ended', function() {
      isPlaying = false
      stopFaceTrack()
    })

    kmediaInstance.on('error', function(error) {
      isPlaying = false
      stopFaceTrack()
    })

    kmediaInstance.on('definitionloaded', function(result) {
      var definition = result && result[0]

      if (!definition || (type !== 'liveStreaming' && type !== 'nonLiveStreaming')) return

      kmediaInstance.definition(definition)
    })

    $app.on('click', function(e) {
      if (!kmediaInstance) return

      if (kmediaInstance.paused()) play()
      else pause()
    })

    $(window).on('beforeunload', function(e) {
      stop()
    })

    if (needCheckVisibilityChange) {
      $(document).on('visibilitychange', function(e) {
        if (document.visibilityState === 'hidden') {
          hasHiddenTab = true

          pause()
        } else {
          hasHiddenTab = false

          if (isPlaying) play()
        }
      })
    }
  }

  function switchMedia() {
    if (!kmediaInstance) return

    kmediaInstance.src({
      src: src,
      type: type, // hls flv file liveStreaming nonLiveStreaming
      mode: mode,
      startTime: startTime,
      endTime: endTime,
      nmediaId: nmediaId,
      querySite: querySite,
      preferredPath: preferredPath,
      websocketUrl: websocketUrl,
      stunService: stunService,
      turnService: turnService
    })
  }

  function play() {
    if (!kmediaInstance) return

    mutePlayer(true)
    kmediaInstance.play()
  }

  function pause(needStop) {
    if (!kmediaInstance) return

    if (needStop) {
      previousDeltaTime = -1

      kmediaInstance.stop()

      if (lodash.isFunction(window.gc)) window.gc()
    } else kmediaInstance.pause()
  }

  function stop() {
    return pause(true)
  }

  function volume(volume) {
    if (!kmediaInstance) return 0

    if (volume === true) volume = 80
    else if (volume === false) volume = 0
    else if (volume == null) volume = void 0
    else volume = +volume || 0

    return kmediaInstance.volume(volume)
  }

  function mutePlayer(muted) {
    if (!kmediaInstance) return true

    muted = muted == null ? void 0 : !!muted

    return kmediaInstance.muted(muted)
  }

  function fullscreenHandler() {
    if (!kmediaInstance) return

    if (kmediaInstance.isFullscreen()) kmediaInstance.exitFullscreen()
    else kmediaInstance.requestFullscreen()
  }

  // postmate-iframe start
  function snapshot(needBlob, needRealSize) {
    return GetAvailableMedia.snapshot($kmediaVideo, needBlob, needRealSize)
  }

  function toggleMuted() {
    var isMuted = mutePlayer()

    mutePlayer(!isMuted)
  }

  function updateProgress(deltaTime) {
    if (!isPlayback) return

    var datetime = null

    if (!lodash.isFinite(deltaTime)) {
      datetime = dayjs(deltaTime)

      if (!datetime.isValid()) return

      deltaTime = datetime.diff(startDatetime, 'second')
    }

    deltaTime = Math.floor(deltaTime)

    if (Number.isNaN(deltaTime) || deltaTime < 0) return

    isAbruptChange = true

    kmediaInstance.currentTime(deltaTime)
  }

  function getCurrentProgress() {
    var datetime = ''
    var deltaTime = 0

    if (!isPlayback) return { datetime: datetime, deltaTime: deltaTime }

    deltaTime = kmediaInstance.currentTime()

    datetime = startDatetime.clone().add(deltaTime, 'second').format()

    var _startDatetime = startDatetime.format()
    var _endDatetime = endDatetime.format()

    return { datetime: datetime, deltaTime: deltaTime, startDatetime: _startDatetime, endDatetime: _endDatetime }
  }

  function emitCurrentProgress(isForce) {
    var currentProgress = getCurrentProgress()

    if (!isForce && previousDeltaTime === currentProgress.deltaTime) return

    previousDeltaTime = currentProgress.deltaTime

    handshakeModel.then(function(parent) {
      var _isAbruptChange = isAbruptChange

      isAbruptChange = false

      if (!parent || !lodash.isFunction(parent.emit)) return

      parent.emit(DSW_HANDSHAKE_MODEL.REALTIME_PROGRESS_EVENT, currentProgress)

      if (_isAbruptChange) parent.emit(DSW_HANDSHAKE_MODEL.UPDATE_PROGRESS_EVENT, currentProgress)
    })
  }

  DSW_HANDSHAKE_MODEL.play = play
  DSW_HANDSHAKE_MODEL.pause = pause
  DSW_HANDSHAKE_MODEL.stop = stop
  DSW_HANDSHAKE_MODEL.snapshot = snapshot
  DSW_HANDSHAKE_MODEL.fullscreen = fullscreenHandler
  DSW_HANDSHAKE_MODEL.toggleMuted = toggleMuted
  DSW_HANDSHAKE_MODEL.updateProgress = updateProgress
  DSW_HANDSHAKE_MODEL.getCurrentProgress = getCurrentProgress
  DSW_HANDSHAKE_MODEL.emitCurrentProgress = emitCurrentProgress
  // postmate-iframe end
})
