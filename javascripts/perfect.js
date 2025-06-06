$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var ZLM_WVP_BASE_URL = DSW_CONSTANT.ZLM_WVP_BASE_URL
  var ZLM_WVP_API_PREFIX = DSW_CONSTANT.ZLM_WVP_API_PREFIX
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var ONLINE_STATUS_LISTS = DSW_CONSTANT.ONLINE_STATUS_LISTS

  var getFilePath = DSW_CONSTANT.getFilePath
  var getWindowSize = DSW_CONSTANT.getWindowSize
  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var USE_ZLM_WVP_MODE = false

  var PERFORMANCE_MAP = {
    0: '表示卡顿',
    1: '表示流畅',
    2: '表示非常流畅'
  }

  var PLAYER_TYPE_H256 = 'h256'
  var PLAYER_TYPE_WEBRTC = 'webrtc'
  var PLAYER_TYPE_JESSIBUCA = 'jessibuca'
  var PLAYER_TYPE_LISTS = [
    { label: 'H265', value: PLAYER_TYPE_H256 },
    { label: 'WebRTC', value: PLAYER_TYPE_WEBRTC },
    { label: 'Jessibuca', value: PLAYER_TYPE_JESSIBUCA }
  ]

  var queryString = WindowQueryString.getQueryString()

  var protocol = queryString.protocol || location.protocol
  var ip = queryString.ip || ''
  var port = queryString.port || ''
  var host = queryString.host || ''

  protocol = lodash.trim(protocol, ': ')
  protocol = !protocol || NONE_REGEXP.test(protocol) ? location.protocol : protocol
  protocol = lodash.trim(protocol, ': ')
  protocol += ':'

  var isHttps = /^\s*https:$/i.test(protocol)

  if (!host && ip) host = ip + (port ? ':' + port : port)

  var baseUrl = queryString.baseUrl
  var apiPrefix = queryString.apiPrefix

  if (!baseUrl) {
    if (host) baseUrl = protocol + '//' + host
    else baseUrl = ZLM_WVP_BASE_URL
  }

  if (apiPrefix == null) apiPrefix = ZLM_WVP_API_PREFIX
  else if (apiPrefix) {
    apiPrefix = lodash.trim(apiPrefix, '/ ')
    apiPrefix = '/' + apiPrefix
  }

  baseUrl = lodash.trimStart(baseUrl, ' ')
  baseUrl = lodash.trimEnd(baseUrl, '/ ')
  baseUrl = baseUrl + apiPrefix
  baseUrl = lodash.trimEnd(baseUrl, '/ ')

  var deviceId = queryString.deviceId || '' // || '34020000001110000001'
  var channelId = queryString.channelId || '' // || '34020000001320000002' || '34020000001320000003'
  var streamId = queryString.streamId

  var type = queryString.mimeType || queryString.type
  // var token = queryString.token
  var secret = queryString.secret || 'c1782caf-b670-42d8-ba90-2244d0b0ee83'
  var moovStartFlag = !FALSITY_REGEXP.test(queryString.moovStartFlag)
  var needRenderScreenYUV = queryString.needRenderScreenYUV != null && !FALSITY_REGEXP.test(queryString.needRenderScreenYUV)

  var appType = queryString.appType || 'app'
  var appStream = queryString.appStream || '' || streamId || '' // || '71'
  var mediaServerId = queryString.mediaServerId

  var defaultH265Timeout = appStream ? 5000 : 2000
  var h265Timeout = Math.max(1000, +queryString.h265Timeout || defaultH265Timeout)
  var useH265WebSocket = !FALSITY_REGEXP.test(queryString.useH265WebSocket)
  var useH265WebPlayer = queryString.useH265WebPlayer != null && !FALSITY_REGEXP.test(queryString.useH265WebPlayer)
  var enableH265Player = queryString.enableH265Player != null && !FALSITY_REGEXP.test(queryString.enableH265Player)

  var startDatetime = queryString.startDatetime || ''
  var playDatetime = queryString.playDatetime || ''
  var endDatetime = queryString.endDatetime || ''
  var useLocalProgress = appStream ? TRUTH_REGEXP.test(queryString.useLocalProgress) : !FALSITY_REGEXP.test(queryString.useLocalProgress)

  var hasAudio = !FALSITY_REGEXP.test(queryString.hasAudio)
  // var useWebRTC = !FALSITY_REGEXP.test(queryString.useWebRTC)
  var useWebRTC = appStream ? TRUTH_REGEXP.test(queryString.useWebRTC) : !FALSITY_REGEXP.test(queryString.useWebRTC)
  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay) && muted
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)

  // device3--38 2022-08-25T16:41:28 2022-08-25T16:42:09
  startDatetime = startDatetime.replace(TRIM_DATETIME_REGEXP, '')
  playDatetime = playDatetime.replace(TRIM_DATETIME_REGEXP, '')
  endDatetime = endDatetime.replace(TRIM_DATETIME_REGEXP, '')
  startDatetime = dayjs(startDatetime) // 2022-08-25T16:41:54
  playDatetime = dayjs(playDatetime) // 2022-08-25T16:42:00
  endDatetime = dayjs(endDatetime) // 2022-08-25T16:42:19

  var deltaDatetime = endDatetime.diff(startDatetime, 'second') || 0
  var totalDuration = formatDuration(deltaDatetime, 'second')

  var isValidDatetime = startDatetime.isValid() && endDatetime.isValid()
  var begintime = isValidDatetime ? startDatetime.format() : '' // 必须 ISO8601 格式
  var endtime = isValidDatetime ? endDatetime.format() : '' // 必须 ISO8601 格式
  var moveto = void 0

  if (isValidDatetime && playDatetime.isValid()) {
    if (playDatetime.isBefore(startDatetime)) playDatetime = startDatetime.clone()
    else if (playDatetime.isAfter(endDatetime)) playDatetime = endDatetime.clone()

    moveto = playDatetime.format()
  } else moveto = void 0

  var isPlayback = isValidDatetime
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var needVideoPanel = queryString.needVideoPanel != null && !FALSITY_REGEXP.test(queryString.needVideoPanel)

  // Live or Video-On-Demand
  appType = TRUTH_REGEXP.test(appType) ? (isPlayback ? 'vod' : 'live') : appType

  var mayBeH265 = false
  var h265PlayUrl = ''
  var h265TimerId = 0
  var simulateCurrentTime = null
  var needForbiddenH265Playback = false

  var streamResult = null
  var needRubbishApiFlag = false

  var player = null
  var timerId = 0
  var progressPromise = null
  var initialDuration = null
  var elapsedDraggedDuration = 0
  var needPausePlay = true
  var needForcePausePlay = false
  var createPlayerPromise = null
  var playH5streamPromise = null
  var betterStartPlayPromise = null

  var isPlaying = false
  var isFromEvent = false
  var isMouseDown = false
  var hasHiddenTab = false
  var hasInteracted = false
  var isAbruptChange = false
  var previousDeltaTime = -1

  var appInstance = null

  var $document = $(document)
  var $app = $('#app')
  var $h5streamVideo = $('#h5streamVideo')
  var $h5streamVideoBox = $('#h5streamVideoBox')
  var $h5streamVideoPaused = $('#h5streamVideoPaused')

  // 播放控制 start
  var $gsH5streamPlayAction = $('#gsH5streamPlayAction')

  var $gsH5streamSelectSpeed = $('#gsH5streamSelectSpeed')
  var $gsH5streamControlButtonFullscreen = $('#gsH5streamControlButtonFullscreen')
  var $gsH5streamControlButtonFullscreenIcon = $('#gsH5streamControlButtonFullscreenIcon')

  var $gsH5streamActionPlayPause = $('#gsH5streamActionPlayPause')
  var $gsH5streamActionPlayPauseIcon = $('#gsH5streamActionPlayPauseIcon')

  var $gsH5streamActionTotalDuration = $('#gsH5streamActionTotalDuration')
  var $gsH5streamActionElapsedDuration = $('#gsH5streamActionElapsedDuration')

  var $gsH5streamActionProgressBar = $('#gsH5streamActionProgressBar')
  var $gsH5streamActionPercentBar = $('#gsH5streamActionPercentBar')
  var $gsH5streamActionProgressDot = $('#gsH5streamActionProgressDot')
  // 播放控制 end

  // 流媒体控制 start
  var $gsH5streamControlAction = $('#gsH5streamControlAction')

  var $gsH5streamControlMuted = $('#gsH5streamControlMuted')
  var $gsH5streamControlMutedIcon = $('#gsH5streamControlMutedIcon')

  var $gsH5streamControlSnapshot = $('#gsH5streamControlSnapshot')
  var $gsH5streamControlCamera = $('#gsH5streamControlCamera')

  var $gsH5streamControlRecord = $('#gsH5streamControlRecord')
  var $gsH5streamControlRecordIcon = $('#gsH5streamControlRecordIcon')

  var $gsH5streamControlPTZ = $('#gsH5streamControlPTZ')
  var $gsH5streamPtzControl = $('#gsH5streamPtzControl')

  var $gsH5streamControlVideoSwitch = $('#gsH5streamControlVideoSwitch')
  var $gsH5streamVideoPanel = $('#gsH5streamVideoPanel')

  var $gsH5streamControlFullscreen = $('#gsH5streamControlFullscreen')
  var $gsH5streamControlFullscreenIcon = $('#gsH5streamControlFullscreenIcon')

  var $gsH5streamControlRefresh = $('#gsH5streamControlRefresh')
  var $gsH5streamControlClose = $('#gsH5streamControlClose')
  // 流媒体控制 end

  var appDom = $app.get(0)
  var h5streamCanvasDom = null
  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoBoxDom = $h5streamVideoBox.get(0)

  var onRemoteStreamDebouncedHandler = lodash.debounce(onRemoteStreamHandler, 300, { leading: true, trailing: false })

  // http://10.74.4.9:18080/api/play/stop/34020000001110000001/34020000001320000002
  // http://10.74.4.9:18080/api/play/start/34020000001110000001/34020000001320000002
  // http://10.74.4.9:8088/index/api/webrtc?app=rtp&stream=34020000001110000001_34020000001320000002&type=play

  // http://10.74.4.9:18080/api/playback/stop/34020000001110000001/34020000001320000002/34020000001110000001_34020000001320000002
  // http://10.74.4.9:18080/api/playback/start/34020000001110000001/34020000001320000002?startTime=2022-12-17%2022:31:39&endTime=2022-12-18%2001:11:37
  // http://10.74.4.9:8088/index/api/webrtc?app=rtp&stream=4003F1E9&type=play

  // http://10.74.4.9:18080/api/playback/pause/4003F1E9
  // http://10.74.4.9:18080/api/playback/resume/4003F1E9
  // http://10.74.4.9:8088/index/api/webrtc?app=rtp&stream=4003F1E9&type=play

  // http://10.74.4.9:18080/api/playback/speed/4003F1E9/2.0
  // http://10.74.4.9:18080/api/playback/seek/4003F1E9/1727
  // http://10.74.4.9:8088/index/api/webrtc?app=rtp&stream=4003F1E9&type=play

  initializePlayer()

  function initializePlayer() {
    $h5streamVideo.hide()
    $h5streamVideoBox.hide()

    if (platform.name === IE_NAME) {
      alert('请使用非 IE 内核浏览器进行播放，推荐使用 Chrome 内核浏览器！')

      return
    }

    initializeVideoPanel()

    screenfull.on('change', function(e) {
      if (screenfull.isFullscreen) {
        $gsH5streamControlFullscreen.attr('title', '退出全屏')
        $gsH5streamControlButtonFullscreen.attr('title', '退出全屏')

        $gsH5streamControlFullscreenIcon.removeClass('fa-arrows-alt').addClass('fa-minimize')
        $gsH5streamControlButtonFullscreenIcon.removeClass('fa-arrows-alt').addClass('fa-minimize')
      } else {
        $gsH5streamControlFullscreen.attr('title', '开启全屏')
        $gsH5streamControlButtonFullscreen.attr('title', '开启全屏')

        $gsH5streamControlFullscreenIcon.removeClass('fa-minimize').addClass('fa-arrows-alt')
        $gsH5streamControlButtonFullscreenIcon.removeClass('fa-minimize').addClass('fa-arrows-alt')
      }
    })

    if (fullscreen) fullscreenHandler()

    createPlayer().then(function(playerInstance) {
      $h5streamVideo.prop('muted', 'muted')
      $gsH5streamPlayAction.hide()

      resizePlayer()

      dealPauseIcon(true)
      initializeControlAction()
      initializePTZControl()

      if (isPlayback) {
        controls = false

        if (isValidDatetime) {
          dealProgressBar(0)
          bindProgressDrag()

          $gsH5streamPlayAction.show()
          $gsH5streamActionTotalDuration.text(totalDuration)
        }
      }

      if (controls) $h5streamVideo.prop('controls', 'controls')
      else {
        $h5streamVideo.prop('controls', false)
        $h5streamVideo.removeProp('controls')
      }

      $app.on('click', function(e) {
        // console.log('The app has been hasInteracted')
        hasInteracted = true
      })

      $h5streamVideoBox.on('click', function(e) {
        // console.log('h5streamVideoBox click')
        e.stopPropagation()
        e.preventDefault()

        togglePlay()
      })

      $gsH5streamActionPlayPause.on('click', function(e) {
        var paused = !h5streamVideoDom || h5streamVideoDom.paused

        if (mayBeH265) {
          if (needForbiddenH265Playback) return

          var paused = togglePlay()

          if (paused && player) player.play()

          return
        }

        $h5streamVideo.triggerHandler('click')

        if (paused && player && lodash.isFunction(player.play)) player.play()
      })

      updateSpeedOptions()

      $gsH5streamSelectSpeed.on('change', function(e) {
        var speed = $gsH5streamSelectSpeed.val()
        var transitionDuration = +speed ? 1 / speed : 0

        throttleUpdateSpeed(speed)
        updateTransitionDuration(transitionDuration)
      })

      $gsH5streamControlButtonFullscreen.on('click', function(e) {
        fullscreenHandler()
      })

      $(window).on('beforeunload', function(e) {
        betterStopPlay().finally(function() {
          stopH5Stream()
        })
      })

      if (needCheckVisibilityChange) {
        $document.on('visibilitychange', function(e) {
          if (document.visibilityState === 'hidden') {
            hasHiddenTab = true
            needForcePausePlay = true

            if (!useWebRTC && !enableH265Player) {
              if (isPlayback && appStream) pausePlaybackApi()

              return
            }

            pauseH5Stream()
          } else {
            hasHiddenTab = false
            needForcePausePlay = false

            if (!useWebRTC && !enableH265Player) return

            if (isPlaying) playH5Stream(void 0, false)
          }
        })
      }
    })
  }

  function createPlayer(isForce, needReset) {
    var playerPromise = null

    if (needReset !== false) {
      if (isForce || !betterStartPlayPromise) stopH5Stream()
      else if (createPlayerPromise) return createPlayerPromise

      // 20231220 强制时必须要重置吗??? 有待验证
      // if (isForce) resetPlayStream()

      resetElapsedDuration()
    }

    if (enableH265Player) playerPromise = createHEVCPlayer()
    else if (useWebRTC) playerPromise = createZLMRTCClient()
    else playerPromise = createJessibucaPlayer()

    var _createPlayerPromise = playerPromise
      .then(function(playerInstance) {
        createPlayerPromise = _createPlayerPromise

        return bindVideoEvent(playerInstance)
      })
      .catch(function(error) {
        stopH5Stream()
        createPlayerPromise = null

        return Promise.reject(error)
      })

    createPlayerPromise = _createPlayerPromise

    return createPlayerPromise
  }

  function bindVideoEvent(playerInstance) {
    window.seekApi = seekApi
    window.updateSpeed = updateSpeed
    window.playerInstance = playerInstance
    window.throttleUpdateSpeed = throttleUpdateSpeed

    $h5streamVideo.off('click').off('volumechange').off('play').off('canplay').off('playing').off('timeupdate').off('waiting').off('pause').off('ended').off('error')

    $h5streamVideo
      .on('click', function(e) {
        // console.log('h5streamVideo click')
        e.stopPropagation()
        e.preventDefault()

        togglePlay()
      })
      .on('volumechange ', function(e) {
        // console.log('h5streamVideo volumechange', $h5streamVideo.prop('muted'))
        $gsH5streamControlMuted.triggerHandler('click', false)
      })
      .on('play', function(e) {
        // console.log('h5streamVideo play', player, $h5streamVideo.prop('currentTime'))
        isPlaying = true

        dealPlayIcon()

        if (!player) playH5Stream(true)
        else if (isPlayback && getRubbishApiFlag()) resumePlaybackApi()

        if (!muted && hasAudio) {
          if (isFromEvent) {
            if (h5streamVideoDom) h5streamVideoDom.muted = false

            $h5streamVideo.prop('muted', false)
          }

          $h5streamVideo.removeProp('muted')
          $gsH5streamControlMuted.triggerHandler('click', false)
        }

        if (isPlayback) {
          var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

          startListenProgress()

          updateElapsedPausedDuration(vSct, false)
          updateElapsedSpeedDuration(vSct, $gsH5streamSelectSpeed.val(), false)
        }

        if (!useWebRTC && !enableH265Player) return

        if (player) startFaceTrack(h5streamVideoDom)
      })
      .on('canplay', function(e) {
        // console.log('h5streamVideo canplay')

        if (!muted && hasAudio) {
          if (h5streamVideoDom) h5streamVideoDom.muted = false

          $h5streamVideo.prop('muted', false)
          $gsH5streamControlMuted.triggerHandler('click', false)
        }

        if (isPlayback === 'none-null-undefined' && !appStream) throttleUpdateSpeed()

        if (!useWebRTC || enableH265Player) return

        clearTimeout(h265TimerId)
        h265TimerId = 0
      })
      .on('playing', function(e) {
        // console.log('h5streamVideo playing', needPausePlay, needForcePausePlay)

        if (needPausePlay || needForcePausePlay) {
          needPausePlay = false
          needForcePausePlay = false

          pauseH5Stream()
        }
      })
      .on('timeupdate', function(e) {
        // console.log('h5streamVideo timeupdate', $h5streamVideo.prop('currentTime'))

        if (!isPlayback) return

        var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

        var elapsedTotalDuration = updateElapsedTotalDuration(vSct, void 0, $gsH5streamSelectSpeed.val())
        elapsedTotalDuration = player ? elapsedTotalDuration : deltaDatetime

        // console.log('elapsedTotalDuration ========= ', elapsedTotalDuration)

        if (useLocalProgress) dealProgressBar(elapsedTotalDuration)
      })
      .on('waiting', function(e) {
        // console.log('h5streamVideo waiting')

        if (!isPlayback || appStream) return

        var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

        updateElapsedPausedDuration(vSct, false)
        updateElapsedSpeedDuration(vSct, $gsH5streamSelectSpeed.val(), false)
      })
      .on('pause', function(e) {
        // console.log('h5streamVideo pause')
        isPlaying = hasHiddenTab

        pauseH5Stream(void 0, !appStream)
        stopFaceTrack()

        if (!isPlayback) return

        var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

        updateElapsedPausedDuration(vSct, false)
        updateElapsedSpeedDuration(vSct, $gsH5streamSelectSpeed.val(), false)
      })
      .on('ended', function(e) {
        // console.log('h5streamVideo ended')

        stopListenProgress()

        // TODO enableH265Player
        if (!useWebRTC) return

        isPlaying = false

        stopH5Stream()
        stopFaceTrack()
      })
      .on('error', function(e) {
        // console.log('h5streamVideo error')

        stopListenProgress()

        // TODO enableH265Player
        if (!useWebRTC) return

        isPlaying = false

        stopH5Stream()
        stopFaceTrack()
      })

    if (!hasInteracted && (muted || !hasAudio || autoplay)) $h5streamVideo.prop('muted', 'muted')

    if (controls) $h5streamVideo.prop('controls', 'controls')
    else {
      $h5streamVideo.prop('controls', false)
      $h5streamVideo.removeProp('controls')
    }

    if (autoplay) {
      $h5streamVideo.prop('autoplay', 'autoplay')

      playH5Stream(void 0, void 0, false)
    } else {
      $h5streamVideo.prop('autoplay', false)
      $h5streamVideo.removeProp('autoplay')
    }

    return playerInstance
  }

  function recreatePlayer(needImmediateStop) {
    if (needImmediateStop) stopH5Stream()

    setTimeout(function() {
      if (!needImmediateStop) stopH5Stream()

      playH5Stream()
    }, 3000)
  }

  function resizePlayer() {
    if (!player || !lodash.isFunction(player.resize)) return

    var windowSize = getWindowSize()
    var width = windowSize.width
    var height = windowSize.height

    try {
      player.resize(width, height)
    } catch (error) {
      // TODO videoCodec === 0 异常？？？
    }
  }

  function onRemoteStreamHandler() {
    // console.log('onRemoteStreamHandler')

    playH5Stream()
    needPausePlay = needPausePlay && !autoplay
  }

  function trySwitch265Stream(isImmediate) {
    clearTimeout(h265TimerId)
    h265TimerId = 0

    h265TimerId = setTimeout(function(e) {
      // console.log('h265TimerId', h265TimerId)
      h265TimerId = 0

      if (openH265WebPlayer()) return

      WindowQueryString.openWindowWithSpecifiedData(location.href, { useWebRTC: false }, false)
    }, isImmediate ? 1000 : h265Timeout)
  }

  function createZLMRTCClient() {
    $h5streamVideo.show()
    $h5streamVideoBox.hide()

    $h5streamVideo = $('#h5streamVideo')
    h5streamVideoDom = $h5streamVideo.get(0)

    return betterStartPlay().then(function(result) {
      var data = result.data

      var url = lodash.get(data, 'rtc.url')
      url = url || lodash.get(data, 'rtc')

      if (isHttps || !url) {
        url = lodash.get(data, 'rtcs.url')
        url = url || lodash.get(data, 'rtcs')
      }

      getH265PlayUrl(data)

      var options = {
        debug: consolelog,
        element: h5streamVideoDom,
        zlmsdpUrl: url,
        audioId: '',
        videoId: '',
        recvOnly: true,
        simulcast: false,
        useCamera: false,
        audioEnable: hasAudio,
        videoEnable: true,
        usedatachannel: false,
        resolution: { w: 0, h: 0 }
      }

      player = new ZLMRTCClient.Endpoint(options)

      player.result = result

      player.on(ZLMRTCClient.Events.WEBRTC_NOT_SUPPORT, function() {
        // console.log('WEBRTC_NOT_SUPPORT', arguments)

        needPausePlay = false

        trySwitch265Stream(true)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ICE_CANDIDATE_ERROR, function() {
        // console.log('WEBRTC_ICE_CANDIDATE_ERROR', arguments)

        needPausePlay = false

        trySwitch265Stream(true)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_OFFER_ANWSER_EXCHANGE_FAILED, function(e) {
        // console.log('WEBRTC_OFFER_ANWSER_EXCHANGE_FAILED', e)

        needPausePlay = false

        trySwitch265Stream(true)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_REMOTE_STREAMS, function(e) {
        // console.log('WEBRTC_ON_REMOTE_STREAMS', e)

        onRemoteStreamHandler()
        // onRemoteStreamDebouncedHandler()
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_LOCAL_STREAM, function() {
        // console.log('WEBRTC_ON_LOCAL_STREAM', arguments)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_CONNECTION_STATE_CHANGE, function(state) {
        // new connecting connected completed closed disconnected failed
        // console.log('WEBRTC_ON_CONNECTION_STATE_CHANGE', state)
        var stopLists = ['completed', 'closed', 'disconnected', 'failed']

        if (~stopLists.indexOf(state)) stopH5Stream()

        if (state === 'connected') trySwitch265Stream()
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_DATA_CHANNEL_OPEN, function() {
        // console.log('WEBRTC_ON_DATA_CHANNEL_OPEN', arguments)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_DATA_CHANNEL_CLOSE, function() {
        // console.log('WEBRTC_ON_DATA_CHANNEL_CLOSE', arguments)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_DATA_CHANNEL_ERR, function() {
        // console.log('WEBRTC_ON_DATA_CHANNEL_ERR', arguments)
      })

      player.on(ZLMRTCClient.Events.WEBRTC_ON_DATA_CHANNEL_MSG, function() {
        // console.log('WEBRTC_ON_DATA_CHANNEL_MSG', arguments)
      })

      player.on(ZLMRTCClient.Events.CAPTURE_STREAM_FAILED, function() {
        // console.log('CAPTURE_STREAM_FAILED', arguments)
      })

      return player
    })
  }

  function createJessibucaPlayer() {
    $h5streamVideo.hide()
    $h5streamVideoBox.show()

    if (!appStream) $gsH5streamSelectSpeed.hide()

    var playerPromise = betterStartPlay().then(function(result) {
      var data = result.data

      var url = lodash.get(data, 'ws_flv.url')
      url = url || lodash.get(data, 'ws_flv')

      if (isHttps || !url) {
        url = lodash.get(data, 'wss_flv.url')
        url = url || lodash.get(data, 'wss_flv')
      }

      getH265PlayUrl(data)

      if (!player) return

      player.result = result

      if (player.hasLoaded()) {
        player.play(url).then(function() {
          needPausePlay = needPausePlay && !autoplay
        })
      } else {
        player.on('load', function() {
          player.play(url).then(function() {
            needPausePlay = needPausePlay && !autoplay
          })
        })
      }

      simulateCurrentTime = IBPPTS.createSimulateCurrentTime()

      return player
    })

    var options = {
      debug: consolelog,
      hasAudio: hasAudio,
      container: h5streamVideoBoxDom,
      videoBuffer: 0.2,
      decoder: 'vendors/jessibuca/decoder.js',
      rotate: 0,
      isFlv: false,
      hotKey: true,
      useWCS: false, // isHttps
      useMSE: true, // 优先级高于 useWCS: true
      autoWasm: true,
      isResize: true,
      isFullResize: false,
      // forceNoOffscreen: true, // deprecated
      wcsUseVideoRender: true,
      timeout: 10,
      loadingTimeout: 10,
      loadingTimeoutReplay: true,
      loadingTimeoutReplayTimes: 3,
      heartTimeout: 10,
      heartTimeoutReplay: true,
      heartTimeoutReplayTimes: 3,
      hiddenAutoPause: needCheckVisibilityChange,
      loadingText: '视频加载中……',
      // background: '',
      recordType: 'mp4', // webm mp4
      isNotMute: !muted && hasAudio,
      keepScreenOn: true,
      showBandwidth: true,
      controlAutoHide: true,
      useWebFullScreen: false,
      autoUseSystemFullScreen: true,
      openWebglAlignment: false,
      wasmDecodeErrorReplay: true,
      wasmDecodeAudioSyncVideo: true,
      supportDblclickFullscreen: true,
      operateBtns: { fullscreen: true, screenshot: true, play: true, audio: true, record: true }
    }

    player = new Jessibuca(options)
    playerPromise.player = player

    $h5streamVideo = $h5streamVideoBox.children('video').eq(0)
    h5streamVideoDom = $h5streamVideo.get(0)

    player.on('load', function() {
      // console.log('load')
    })

    player.on('timeUpdate', function(pts) {
      // console.log('timeUpdate', pts, isPlayback)

      if (!isPlayback || appStream) return

      var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

      var elapsedTotalDuration = updateElapsedTotalDuration(vSct, void 0, $gsH5streamSelectSpeed.val())
      elapsedTotalDuration = player ? elapsedTotalDuration : deltaDatetime

      if (useLocalProgress) dealProgressBar(elapsedTotalDuration)
    })

    player.on('videoInfo', function(e) {
      // console.log('videoInfo', e)

      var encType = e && e.encType

      mayBeH265 = mayBeH265 || /h265/i.test(encType)

      if (mayBeH265) openH265WebPlayer()
    })

    player.on('audioInfo', function(e) {
      // console.log('audioInfo', e)
    })

    player.on('log', function() {
      // console.log('log', arguments)
    })

    player.on('error', function(error) {
      // console.log('error', error)
      needPausePlay = false

      if (!needForcePausePlay) recreatePlayer()
    })

    player.on('kBps', function(bps) {
      // console.log('kBps', bps)
    })

    player.on('start', function() {
      // console.log('start')
    })

    player.on('play', function() {
      // console.log('play')

      // 20230718 新增 H265 播放处理
      startFaceTrack(h5streamVideoDom).catch(function(error) {
        // console.log('mayBeH265', mayBeH265)
        mayBeH265 = true

        if (openH265WebPlayer()) return

        h5streamCanvasDom = $h5streamVideoBox.children('canvas').not('.gs-h5stream-recognization-canvas').get(0)

        if (needForbiddenH265Playback) $gsH5streamPlayAction.hide()

        if (needPausePlay) {
          needPausePlay = false
          pauseH5Stream()

          return
        } else if (isPlayback) startListenProgress()

        dealPlayIcon()

        try {
          h5streamVideoDom.play()
        } catch(error) {
          // TODO 播放异常
        }
      })
    })

    player.on('pause', function() {
      // console.log('pause', isPlayback)

      stopListenProgress()

      if (!isPlayback || appStream) return

      var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

      updateElapsedPausedDuration(vSct, false)
      updateElapsedSpeedDuration(vSct, $gsH5streamSelectSpeed.val(), false)
    })

    player.on('stats', function(e) {
      if (consolelog) console.log('stats', e)
    })

    player.on('timeout', function(error) {
      // console.log('timeout', error)

      needPausePlay = false
      needForcePausePlay = true

      recreatePlayer(true)
    })

    player.on('loadingTimeout', function() {
      // console.log('loadingTimeout')
      needPausePlay = false
    })

    player.on('delayTimeout', function() {
      // console.log('delayTimeout')
      needPausePlay = false
    })

    // TODO 也可监听 webFullscreen 事件
    player.on('fullscreen', function(isFullscreen) {
      // console.log('fullscreen', isFullscreen)
    })

    player.on('mute', function(isMuted) {
      // console.log('mute', isMuted, h5streamVideoDom.muted, player.isMute())
      // $gsH5streamControlMuted.triggerHandler('click', false)
    })

    player.on('performance', function(performance) {
      // console.log('performance', performance, PERFORMANCE_MAP[performance])
    })

    player.on('recordStart', function() {
      // console.log('recordStart', arguments)
    })

    player.on('recordEnd', function() {
      // console.log('recordEnd', arguments)
    })

    player.on('recordingTimestamp', function(timestamp) {
      // console.log('recordingTimestamp', arguments)
    })

    player.on('playToRenderTimes', function(e) {
      // console.log('playToRenderTimes', e)
    })

    // 可以监听 decoder 加载超时时，暂停播放，防止永久等待下去
    player.on('InitDecoderWorkerTimeout', function(e) {
      // console.log('InitDecoderWorkerTimeout', e)
    })

    // 处理浏览器 webgl 丢失的问题，防止一直白屏播放
    player.on('webglContextLostError', function(e) {
      // console.log('webglContextLostError', e)
    })

    return playerPromise
  }

  /**
   * https://github.com/numberwolf/h265web.js#能力矩阵
   * https://github.com/numberwolf/h265web.js/wiki/【说明】API使用
   * https://github.com/numberwolf/h265web.js/wiki/【说明】创建播放器
   * 1、Websocket FLV/TS/HEVC
   * 2、HTTP FLV/TS/HEVC/HLS/MP4/MOV/MKV/PS
   * 3、LIVE: FLV/TS/HEVC/HLS
   * 4、VOD: MP4/FLV/TS/MOV/MKV/PS
   */
  function createHEVCPlayer() {
    var _resolve = null

    // TODO 可考虑移至全局 clear cache count
    window.STATICE_MEM_playerCount = -1
    window.STATICE_MEM_playerIndexPtr = 0

    $h5streamVideo.hide()
    $h5streamVideoBox.show()

    return betterStartPlay().then(function(result) {
      var data = result.data

      var url = getH265PlayUrl(data)

      var windowSize = getWindowSize()
      var width = windowSize.width
      var height = windowSize.height

      var token = 'base64:QXV0aG9yOmNoYW5neWFubG9uZ3xudW1iZXJ3b2xmLEdpdGh1YjpodHRwczovL2dpdGh1Yi5jb20vbnVtYmVyd29sZixFbWFpbDpwb3JzY2hlZ3QyM0Bmb3htYWlsLmNvbSxRUTo1MzEzNjU4NzIsSG9tZVBhZ2U6aHR0cDovL3h2aWRlby52aWRlbyxEaXNjb3JkOm51bWJlcndvbGYjODY5NCx3ZWNoYXI6bnVtYmVyd29sZjExLEJlaWppbmcsV29ya0luOkJhaWR1'

      player = new265webjs(url, {
        // type: type, // mp4/hls/ts/raw265/flv 播放文件的类型,不填写自动识别
        token: token,
        player: 'h5streamVideoBox', // 播放窗口的dom的id值
        width: width,
        height: height,
        extInfo: {
          core: 0, // 0: 默认播放内核 1: 备用播放内核
          rawFps: 30, // HEVC/AVC裸流播放时候的帧率设定
          autoCrop: false, // 如果播放器配置的长宽与视频纵横比不匹配，自动裁剪黑边区域
          moovStartFlag: moovStartFlag, // Mp4 的 moov box 是否前置 关联到动态加载
          coreProbePart: 0.3, // 探测 Mp4 媒体的属性，百分比 0.0~1.0, 正常 moov 前置的文件都用0.1(10%)可以（只适用于备用播放内核)
          ignoreAudio: +!hasAudio, // 0: 带音频播放 1: 忽略音频播放(只对H265视频生效)
          probeSize: 8192, // HTTP-FLV直播模式下的探测长度
          autoPlay: autoplay, // 是否开启自动播放 HTTP-FLV 265+264、 HTTP-TS 265+264、 HLS 264
          cacheLength: 50, // 是否手动设置缓存长度 MP4 265
        }
      })

      player.result = result

      // 媒体文件当前加载成功，可以进行播放
      player.onLoadFinish = function() {
        // console.log('onLoadFinish')

        needPausePlay = false
      }

      // 播放器封面图加载完成
      player.onReadyShowDone = function() {
        // console.log('onReadyShowDone', autoplay, player.isPlaying())

        if (autoplay && !player.isPlaying()) player.play()

        $h5streamVideo = $h5streamVideoBox.find('video').eq(0)
        h5streamVideoDom = $h5streamVideo.get(0)

        if (lodash.isFunction(_resolve)) _resolve(player)
      }

      // 当前正在缓存帧数据
      player.onLoadCache = function() {
        // console.log('onLoadCache')
      }

      // 帧数据缓存完成
      player.onLoadCacheFinshed = function() {
        // console.log('onLoadCacheFinshed')
      }

      // 播放器缓冲进度
      player.onCacheProcess = function(cachePTS) {
        // console.log('onCacheProcess', cachePTS)
      }

      // 播放器当前播放PTS时刻更新
      player.onPlayTime = function(videoPTS) {
        // console.log('onPlayTime', videoPTS)
      }

      // 播放器媒体播放结束
      player.onPlayFinish = function() {
        // console.log('onPlayFinish')
      }

      // 主要用于SEEK完成做一些操作
      player.onSeekFinish = function() {
        // console.log('onSeekFinish')
      }

      // 播放器播放状态
      player.onPlayState = function(isPlaying) {
        // console.log('onPlayState', isPlaying)
      }

      // 开启全屏
      player.onOpenFullScreen = function() {
        // console.log('onOpenFullScreen')
      }

      // 关闭全屏事件
      player.onCloseFullScree = function() {
        // console.log('onCloseFullScree', arguments)
      }

      // 可以利用事件回调的YUV做全屏播放
      // 需要调用 setRenderScreen 函数开启才可以收到事件回调数据
      player.onRender = function(width, height, imageBufferY, imageBufferB, imageBufferR) {
        // console.log('onRender', width, height, imageBufferY, imageBufferB, imageBufferR)
      }

      player.do()
      player.setRenderScreen(needRenderScreenYUV)

      // return player

      return new Promise(function(resolve, reject) {
        _resolve = resolve
      })
    })
  }

  function togglePlay() {
    var paused = !h5streamVideoDom || h5streamVideoDom.paused

    isFromEvent = true

    if (paused) playH5Stream(void 0, false)
    else pauseH5Stream()

    return paused
  }

  function playH5Stream(isForce, needMuted, needResumeApi) {
    // console.log('playH5Stream============================', isForce, betterStartPlayPromise)
    if (playH5streamPromise) return playH5streamPromise

    isForce = isForce || !betterStartPlayPromise
    hasInteracted = hasInteracted || needMuted === false

    if (isForce) stopH5Stream()

    dealPlayIcon()

    isForce = isForce || !player

    var playerPromise = createPlayer(isForce)

    playH5streamPromise = playerPromise
      .then(function(playerInstance) {
        if (!hasInteracted && needMuted !== false) $h5streamVideo.prop('muted', 'muted')

        if (isPlayback) {
          startListenProgress()

          if (!isForce && getRubbishApiFlag() && (USE_ZLM_WVP_MODE || needResumeApi !== false)) {
            resumePlaybackApi()
          }

          if (isValidDatetime) {
            if (!appStream) throttleUpdateSpeed()

            updateTransitionDuration()
          }
        }

        try {
          h5streamVideoDom.play()
        } catch(error) {
          // TODO 播放异常
        }

        if (enableH265Player) {
          if (!playerInstance.isPlaying()) playerInstance.play()
        } else if (!useWebRTC) {
          if (playerInstance.isPlaying()) {
            playerInstance.pause().then(function() {
              playerInstance.play()
            })
          } // else playerInstance.play()
        }

        // 20240108 暂停后重启，依然没有声音??? 那就再试试
        $gsH5streamControlMuted.triggerHandler('click', false)

        return playerInstance
      })
      .finally(function() {
        playH5streamPromise = null
        // console.log('playH5Stream============================OK', isForce, hasInteracted)
      })

    return playH5streamPromise
  }

  function pauseH5Stream(needStop, needPauseApi) {
    // console.log('pauseH5Stream============================', needStop)
    dealPauseIcon(void 0, needStop)

    try {
      h5streamVideoDom.pause()
    } catch(error) {
      // TODO 暂停异常
    }

    if (isPlayback) {
      stopListenProgress()

      if (streamId && needPauseApi !== false) {
        if (needStop) stopPlaybackApi()
        else pausePlaybackApi()
      }

      if (isValidDatetime) updateTransitionDuration(0)
    } else if (needStop) resetPlayStream()

    if (!useWebRTC || enableH265Player) {
      if (player) player.pause()

      if (!isPlayback && enableH265Player) betterStartPlayPromise = null
    }

    if (!player || !needStop) return

    if (enableH265Player) player.release()
    else if (useWebRTC) player.close()
    else player.destroy()

    player = null

    if (needPauseApi !== false) previousDeltaTime = -1
    // resetElapsedDuration()

    if (lodash.isFunction(window.gc)) window.gc()
  }

  function stopH5Stream(needPauseApi) {
    return pauseH5Stream(true, needPauseApi)
  }

  function dealPlayIcon() {
    $h5streamVideoPaused.fadeOut()

    $gsH5streamActionPlayPauseIcon
      .removeClass('fa-rotate-left')
      .removeClass('fa-play')
      .addClass('fa-pause')
  }

  function dealPauseIcon(needShow, needStop) {
    if (needShow) $h5streamVideoPaused.show()
    else $h5streamVideoPaused.fadeIn()

    $gsH5streamActionPlayPauseIcon.removeClass('fa-pause')

    if (needStop) $gsH5streamActionPlayPauseIcon.addClass('fa-rotate-left')
    else $gsH5streamActionPlayPauseIcon.addClass('fa-play')
  }

  function fullscreenHandler() {
    if (!screenfull.isEnabled || (!appDom && !h5streamVideoDom)) return

    if (screenfull.isFullscreen) screenfull.exit()
    else {
      if (useWebRTC && !enableH265Player) screenfull.request(appDom || h5streamVideoDom)
      else screenfull.request(appDom || h5streamVideoBoxDom)
    }
  }

  function bindProgressDrag() {
    $gsH5streamActionProgressBar.on('mousedown', mouseDownHandler)
  }

  function updateTransitionDuration(transitionDuration) {
    if (transitionDuration == null) {
      transitionDuration = $gsH5streamSelectSpeed.val()
      transitionDuration = +transitionDuration ? 1 / transitionDuration : 0
    } else transitionDuration = +transitionDuration || 0

    transitionDuration += 's'

    $gsH5streamActionPercentBar.css('transition-duration', transitionDuration)
    $gsH5streamActionProgressDot.css('transition-duration', transitionDuration)
  }

  // var throttleMouseMoveHandler = mouseMoveHandler
  var throttleMouseMoveHandler = lodash.throttle(mouseMoveHandler, 50, { leading: true, trailing: true })

  function mouseDownHandler(e) {
    if (needForbiddenH265Playback && mayBeH265) return

    isMouseDown = true

    pauseH5Stream(void 0, !appStream)
    throttleMouseMoveHandler(e)

    $gsH5streamPlayAction.on('mousemove', throttleMouseMoveHandler)
    $gsH5streamPlayAction.one('mouseleave', mouseUpHandler)

    $document.one('mouseup', mouseUpHandler)
  }

  function mouseMoveHandler(e, needUpdateSeek, needPlay) {
    if (!isMouseDown && !needUpdateSeek) return

    var width = $gsH5streamActionProgressBar.width()
    var position = $gsH5streamActionProgressBar.position()

    var clientX = e.clientX
    var positionLeft = position.left

    var deltaX = clientX - positionLeft
    deltaX = +deltaX || 0

    deltaX = Math.min(deltaX, width)
    deltaX = Math.max(deltaX, 0)

    var progressPercent = width ? deltaX / width : 0
    var deltaTime = deltaDatetime * progressPercent

    isAbruptChange = true

    deltaTime = Math.floor(deltaTime)

    var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

    dealProgressBar(deltaTime)
    updateElapsedDuration(vSct, deltaTime)

    if (needUpdateSeek) updateSeek(deltaTime, needPlay)
  }

  function mouseUpHandler(e) {
    isMouseDown = false

    mouseMoveHandler(e, true, true)

    if (lodash.isFunction(throttleMouseMoveHandler.cancel)) throttleMouseMoveHandler.cancel()

    $gsH5streamPlayAction.off('mousemove', throttleMouseMoveHandler)
    $gsH5streamPlayAction.off('mouseleave', mouseUpHandler)

    $document.off('mouseup', mouseUpHandler)
  }

  function updateSeek(deltaTime, needPlay) {
    if (!isValidDatetime) return false

    deltaTime = +deltaTime

    if (Number.isNaN(deltaTime)) return false

    var hasH5streamPlayer = !!player

    if ((!appStream && h5streamVideoDom.paused) || !hasH5streamPlayer) playH5Stream(void 0, !hasH5streamPlayer)

    deltaTime = Math.min(deltaTime, deltaDatetime)
    deltaTime = Math.floor(deltaTime)

    if (!useLocalProgress && isPlayback) elapsedDraggedDuration = true

    if (needPlay) {
      setTimeout(function(e) {
        if (!player) return

        if (!useWebRTC || enableH265Player) player.play()

        seekApi(deltaTime).finally(function() {
          if (appStream) {
            needRubbishApiFlag = true
            betterStartPlayPromise = null

            stopH5Stream(false)
            createPlayer(void 0, false)

            return
          }

          playH5Stream(void 0, false)
        })

        if (enableH265Player) player.seek(deltaTime)
      }, 300)
    } else {
      if ((!useWebRTC || enableH265Player) && player) player.play()

      seekApi(deltaTime).finally(function() {
        if (appStream) {
          needRubbishApiFlag = true
          betterStartPlayPromise = null

          stopH5Stream(false)
          createPlayer(void 0, false)

          return
        }

        playH5Stream(void 0, false)
      })

      if (enableH265Player) player.seek(deltaTime)
    }

    return true
  }

  // var throttleUpdateSpeed = updateSpeed
  var throttleUpdateSpeed = lodash.throttle(updateSpeed, 1000, { leading: true, trailing: true })

  function updateSpeed(speed, stream) {
    if (!isValidDatetime) return false

    if (speed == null) speed = $gsH5streamSelectSpeed.val()

    speed = +speed || 1

    speedApi(speed, stream)

    if (player && enableH265Player) player.setPlaybackRate(speed)

    return true
  }

  function playbackCallback(e, userdata) {
    var event = JSON.parse(e)

    if (consolelog) console.log(event)

    var type = event.type
    var pbEnd = event.pbEnd
    var pbTime = event.pbTime
    var strTime = event.strTime

    if (pbTime) strTime = pbTime.strTime || strTime
    else if (pbEnd) strTime = pbEnd.strTime || strTime

    var pbSessionId = event.pbSessionId
    var strSession = pbSessionId ? pbSessionId.strSession : ''

    if (type === 'H5S_EVENT_PB_TIME') dealProgress(strTime)
    else if (type === 'H5S_EVENT_PB_END') dealProgress(strTime)
    else if (type === 'H5S_EVENT_PB_SESSION_ID') playbackSessionId = strSession
  }

  function dealProgress(currentDatetime) {
    if (!currentDatetime || !isValidDatetime) return

    currentDatetime = dayjs(currentDatetime)

    var deltaTime = currentDatetime.diff(startDatetime, 'second')

    dealProgressBar(deltaTime)
  }

  function dealProgressBar(deltaTime) {
    deltaTime = +deltaTime
    deltaTime = Number.isNaN(deltaTime) ? Number.MAX_SAFE_INTEGER : deltaTime

    if (deltaTime >= deltaDatetime) stopH5Stream()

    deltaTime = Math.min(deltaTime, deltaDatetime)

    updateProgressBar(deltaTime)
    updateProgressTime(deltaTime)
  }

  function updateProgressBar(deltaTime) {
    deltaTime = +deltaTime || 0

    var deltaTotal = deltaDatetime || 1

    var progressPercent = deltaTime / deltaTotal * 100

    if (!progressPercent) {
      updateTransitionDuration(0)

      setTimeout(function(e) {
        updateTransitionDuration()
      }, 50)
    }

    progressPercent += '%'

    $gsH5streamActionPercentBar.css('width', progressPercent)
    $gsH5streamActionProgressDot.css('left', progressPercent)
  }

  function updateProgressTime(deltaTime) {
    deltaTime = +deltaTime || 0

    deltaTime = formatDuration(deltaTime, 'second')

    $gsH5streamActionElapsedDuration.text(deltaTime)

    emitCurrentProgress()
  }

  function updateSpeedOptions(needDelete) {
    needDelete = needDelete === true

    var $toDeleteOptions = $gsH5streamSelectSpeed
      .children('option')
      .show()
      .filter(function(index, item) {
        var $item = $(item)
        var value = +$item.val()

        if (lodash.isNaN(value)) return true

        return appStream ? value < 1 : value > 4
      })
      .hide()

    if (needDelete) $toDeleteOptions.remove()
  }

  function initializeControlAction() {
    // 静音、截图、拍照、录像、云台、切换、全屏、刷新、关闭
    $gsH5streamControlAction.on('click', function(e) {
      e.stopPropagation()
    })

    $gsH5streamControlMuted.on('click', function(e, needUpdate) {
      needUpdate = needUpdate !== false

      var isMuted = $h5streamVideo.prop('muted')
      // console.log('isMuted', isMuted, needUpdate)

      if (needUpdate && hasAudio) {
        if (isMuted) {
          $h5streamVideo.prop('muted', false)
          $h5streamVideo.removeProp('muted')
        } else $h5streamVideo.prop('muted', 'muted')
      }

      isMuted = $h5streamVideo.prop('muted')

      var isPlayerMuted = !player || !lodash.isFunction(player.isMute) || player.isMute()

      // console.log('isPlayerMuted', isMuted, needUpdate, isPlayerMuted)

      if (isMuted) {
        if (player && !isPlayerMuted) {
          if (lodash.isFunction(player.mute)) player.mute()
          else if (lodash.isFunction(player.setVoice)) player.setVoice(0)
        }

        $gsH5streamControlMuted.attr('title', '关闭静音')
        $gsH5streamControlMutedIcon.removeClass('fa-volume-high').addClass('fa-volume-xmark')
      } else {
        if (player && isPlayerMuted) {
          if (lodash.isFunction(player.cancelMute)) player.cancelMute()
          else if (lodash.isFunction(player.setVoice)) player.setVoice(1)
        }

        $gsH5streamControlMuted.attr('title', '开启静音')
        $gsH5streamControlMutedIcon.removeClass('fa-volume-xmark').addClass('fa-volume-high')
      }
    })
    $gsH5streamControlMuted.triggerHandler('click', false)

    $gsH5streamControlSnapshot.on('click', function(e) {
      if (mayBeH265) {
        CanvasFamily.getCanvasBlobImage(h5streamCanvasDom).then(function(result) {
          var base64Image = result.base64Image

          FileSaver.saveAs(base64Image, dayjs().format())
        })

        return
      }

      H5sSnapshot(h5streamVideoDom, dayjs().format())
    })

    $gsH5streamControlCamera.on('click', function(e) {
      // TODO
    })

    if (isPlayback) {
      $gsH5streamControlPTZ.remove()
      $gsH5streamPtzControl.remove()
      $gsH5streamControlRecord.remove()
    } else {
      $gsH5streamControlPTZ.on('click', function(e) {
        $gsH5streamPtzControl.toggle()
      })
      // $gsH5streamControlRecord
      // $gsH5streamControlRecordIcon
    }

    $gsH5streamControlFullscreen.on('click', function(e) {
      fullscreenHandler()
    })

    $gsH5streamControlRefresh.on('click', function(e) {
      var needReload = e.ctrlKey

      refresh(needReload)
    })

    $gsH5streamControlClose.on('click', function(e) {
      stop()
    })
  }

  function initializePTZControl() {
    if (isPlayback) return

    var that = null

    var $gsH5streamPtzControlTitle = $('#gsH5streamPtzControlTitle')
    var $gsH5streamPtzControlTitleClose = $('#gsH5streamPtzControlTitleClose')

    var $gsH5streamPtzControlDirection = $('#gsH5streamPtzControlDirection')
    var $gsH5streamPtzControlAction = $('#gsH5streamPtzControlAction')

    var $gsH5streamPtzControlSet = $($gsH5streamPtzControlAction).add($gsH5streamPtzControlDirection)

    $gsH5streamPtzControl
      .draggabilly({
        handle: $gsH5streamPtzControlTitle.get(0),
        containment: appDom
      })
      .one('dragStart', function(e, pointer) {
        $gsH5streamPtzControl.css({ right: 'auto' })
      })

    $gsH5streamPtzControlTitleClose.on('click', function(e) {
      $gsH5streamPtzControl.hide()
    })

    $gsH5streamPtzControlSet.on('mousedown', '[data-action]', function(e) {
      var $this = $(this)

      var action = $this.data('action')

      if (!action) return

      that = $this

      ptzControlApi(action)

      $this.addClass('running')
    })

    $document.on('mouseup', function(e) {
      if (!that) return

      var $this = that

      that = null

      ptzControlApi()

      $this.removeClass('running')
    })
  }

  function initializeVideoPanel() {
    if (!needVideoPanel) {
      $gsH5streamVideoPanel.remove()
      $gsH5streamControlVideoSwitch.remove()

      return
    }

    var $gsH5streamVideoPanelTitle = $('#gsH5streamVideoPanelTitle')
    var $gsH5streamVideoPanelTitleClose = $('#gsH5streamVideoPanelTitleClose')

    $gsH5streamControlVideoSwitch.on('click', function(e) {
      $gsH5streamVideoPanel.toggle()

      var isVisible = $gsH5streamVideoPanel.is(':visible')

      if (!isVisible) return

      updatePickerOptions()
    })

    $gsH5streamVideoPanel
      .draggabilly({
        handle: $gsH5streamVideoPanelTitle.get(0),
        containment: appDom
      })
      .one('dragStart', function(e, pointer) {
        $gsH5streamVideoPanel.css({ right: 'auto' })
      })

    $gsH5streamVideoPanelTitleClose.on('click', function(e) {
      $gsH5streamVideoPanel.hide()
    })

    initializeApplication()
  }

  // 初始化 应用
  function initializeApplication() {
    appInstance = new Vue({
      el: '#gsH5streamVideoPanelContent',
      data: function() {
        return {
          deviceLists: [],
          channelLists: [],

          keywordsForDevice: '',
          keywordsForChannel: '',

          formModel: {
            useRTSP: !!appStream,
            isVODMode: isPlayback,
            useRemote: false,
            keywords: '',
            playerType: '',
            onlineStatus: '',
            device: null,
            channel: null,
            datetimeLists: [begintime, endtime]
          },

          formRules: {},

          pickerOptions: {}
        }
      },
      computed: {
        useRTSP: function() {
          var formModel = this.formModel

          var useRTSP = formModel.useRTSP

          return useRTSP
        },
        isVODMode: function() {
          var formModel = this.formModel

          var isVODMode = formModel.isVODMode

          return isVODMode
        },
        useRemote: function() {
          var formModel = this.formModel

          var useRemote = formModel.useRemote

          return useRemote
        },
        playerType: function() {
          var formModel = this.formModel

          var playerType = formModel.playerType

          return playerType
        },
        onlineStatus: function() {
          var formModel = this.formModel

          var onlineStatus = formModel.onlineStatus

          return onlineStatus
        },
        datetimeLists: function() {
          var formModel = this.formModel

          var datetimeLists = formModel.datetimeLists

          return datetimeLists
        },
        device: function() {
          var formModel = this.formModel

          var device = formModel.device

          return device
        },
        channel: function() {
          var formModel = this.formModel

          var channel = formModel.channel

          return channel
        },
        deviceNo: function() {
          var device = this.device

          var deviceNo = lodash.get(device, 'deviceId', null)

          return deviceNo
        },
        channelNo: function() {
          var channel = this.channel

          var channelNo = lodash.get(channel, 'channelId', null)

          return channelNo
        },
        appType: function() {
          var channel = this.channel

          var appType = lodash.get(channel, 'app', null)

          return appType
        },
        appStream: function() {
          var channel = this.channel

          var appStream = lodash.get(channel, 'stream', null)

          return appStream
        },
        mediaServerId: function() {
          var channel = this.channel

          var mediaServerId = lodash.get(channel, 'mediaServerId', null)

          return mediaServerId
        },
        canPlay: function() {
          var useRTSP = this.useRTSP
          var isVODMode = this.isVODMode

          var device = this.device
          var channel = this.channel

          var datetimeLists = this.datetimeLists

          var deviceOnLine = lodash.get(device, 'onLine')
          var channelStatus = lodash.get(channel, 'status')

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var canPlay = false

          if (!channel) return canPlay

          if (useRTSP) canPlay = true
          else if (deviceOnLine && channelStatus) {
            if (isVODMode) {
              if (startDatetime && startDatetime !== endDatetime) canPlay = true
              else canPlay = false
            } else canPlay = true
          }

          return canPlay
        },
        canPlayOffline: function() {
          var canPlay = this.canPlay
          var useRTSP = this.useRTSP
          var isVODMode = this.isVODMode

          var channel = this.channel

          var datetimeLists = this.datetimeLists

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var canPlayOffline = false

          if (canPlay || !channel) return canPlayOffline

          if (useRTSP) canPlayOffline = true
          else if (isVODMode) {
            if (startDatetime && startDatetime !== endDatetime) canPlayOffline = true
            else canPlayOffline = false
          } else canPlayOffline = true

          return canPlayOffline
        }
      },
      watch: {
        useRTSP: function(val, oldVal) {
          this.deviceLists = []
          this.channelLists = []

          this.keywordsForDevice = ''
          this.keywordsForChannel = ''

          this.formModel.device = null
          this.formModel.channel = null

          this.refreshDeviceChannelLists(!val, true)
        },
        isVODMode: function(val, oldVal) {
          var useRTSP = this.useRTSP

          if (!useRTSP) return

          this.keywordsForDevice = ''
          this.keywordsForChannel = ''

          this.refreshDeviceChannelLists(false)
        },
        useRemote: function(val, oldVal) {
          this.keywordsForDevice = ''
          this.keywordsForChannel = ''

          if (val) return

          this.refreshDeviceChannelLists(false)
        },
        onlineStatus: function(val, oldVal) {
          this.refreshDeviceChannelLists(null, true)
        },
        device: function(val, oldVal) {
          // console.log('formModel.device', val, oldVal)

          this.getChannelLists()
        },
        channel: function(val, oldVal) {
          // console.log('formModel.channel', val, oldVal)
        }
      },
      created: function() {
        this.PLAYER_TYPE_LISTS = PLAYER_TYPE_LISTS
        this.ONLINE_STATUS_LISTS = ONLINE_STATUS_LISTS

        this.deviceOptions = []

        this.initializePlayerType()

        this.getDeviceLists()
      },
      methods: {
        initializePlayerType: function() {
          var formModel = this.formModel

          if (enableH265Player) formModel.playerType = PLAYER_TYPE_H256
          else if (useWebRTC) formModel.playerType = PLAYER_TYPE_WEBRTC
          else formModel.playerType = PLAYER_TYPE_JESSIBUCA
        },
        refreshDeviceChannelLists: function(needUpdateDevice, needUpdateChannel) {
          needUpdateDevice = needUpdateDevice === null ? needUpdateDevice : needUpdateDevice !== false
          needUpdateChannel = needUpdateChannel === true

          if (needUpdateDevice !== false) {
            if (needUpdateDevice) this.getDeviceLists()
            else if (needUpdateDevice === null) this.updateDeviceLists()

            if (needUpdateChannel) this.getChannelLists()

            return
          }

          this.getChannelLists()
        },
        updateDeviceLists: function() {
          var onlineStatus = this.onlineStatus
          var deviceOptions = this.deviceOptions

          deviceOptions = lodash.isArray(deviceOptions) ? deviceOptions : []

          var lists = deviceOptions.filter(function(item) {
            var onLine = lodash.get(item, 'onLine')

            if (TRUTH_REGEXP.test(onlineStatus)) return !!onLine

            if (FALSITY_REGEXP.test(onlineStatus)) return !onLine

            return true
          })

          var firstItem = lists.find(function(item) {
            var deviceNo = lodash.get(item, 'deviceId')

            return deviceId === deviceNo
          })

          firstItem = firstItem || lists[0] || null

          this.deviceLists = lists
          // this.keywordsForChannel = ''

          this.formModel.device = firstItem
        },
        getDeviceLists: function(query, needInitialValue) {
          var useRTSP = this.useRTSP

          if (useRTSP) this.getChannelLists(query, needInitialValue)
          else this.getNationalStandardEquipmentListApi(query, needInitialValue)
        },
        getChannelLists: function(query, needInitialValue) {
          var useRTSP = this.useRTSP

          if (useRTSP) this.getPullStreamProxyListApi(query, needInitialValue)
          else this.getNationalStandardEquipmentChannelListApi(query, needInitialValue)
        },
        getPullStreamProxyListApi: function(query, needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var isVODMode = this.isVODMode
          var onlineStatus = this.onlineStatus
          var keywordsForChannel = this.keywordsForChannel

          query = query || keywordsForChannel

          getPullStreamProxyListApi(query, onlineStatus)
            .then(function(result) {
              var data = lodash.get(result, 'data')
              var lists = lodash.get(data, 'list')

              if (!lodash.isArray(lists)) lists = []

              lists = lists.filter(function(item) {
                var history = lodash.get(item, 'history')

                return isVODMode ? !!history : !history
              })

              var firstItem = lists.find(function(item) {
                var app = lodash.get(item, 'app')
                var stream = lodash.get(item, 'stream')

                return appType + '@' + appStream === app + '@' + stream
              })

              firstItem = firstItem || lists[0] || null

              self.channelLists = lists

              if (!needInitialValue) return

              self.formModel.channel = firstItem
            })
            .catch(function(error) {
              var isCanceled = lodash.get(error, 'isCanceled')

              if (isCanceled) return

              self.channelLists = []

              self.formModel.channel = null
            })
        },
        getNationalStandardEquipmentListApi: function(query, needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var onlineStatus = this.onlineStatus
          var keywordsForDevice = this.keywordsForDevice

          query = query || keywordsForDevice

          getNationalStandardEquipmentListApi()
            .then(function(result) {
              var data = lodash.get(result, 'data')
              var lists = lodash.get(data, 'list')

              if (!lodash.isArray(lists)) lists = []

              var firstItem = lists.find(function(item) {
                var deviceNo = lodash.get(item, 'deviceId')

                return deviceId === deviceNo
              })

              if (!firstItem) {
                firstItem = lists.find(function(item) {
                  var onLine = lodash.get(item, 'onLine')

                  return !!onLine
                })
              }

              firstItem = firstItem || lists[0] || null

              self.deviceLists = lists
              self.deviceOptions = lists
              self.keywordsForChannel = ''

              if (!needInitialValue) return

              self.formModel.device = firstItem
            })
            .catch(function(error) {
              var isCanceled = lodash.get(error, 'isCanceled')

              if (isCanceled) return

              self.deviceLists = []
              self.keywordsForChannel = ''

              self.formModel.device = null
            })
        },
        getNationalStandardEquipmentChannelListApi: function(query, needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var deviceNo = this.deviceNo
          var onlineStatus = this.onlineStatus
          var keywordsForChannel = this.keywordsForChannel

          query = query || keywordsForChannel

          getNationalStandardEquipmentChannelListApi(deviceNo, { query: query, online: onlineStatus })
            .then(function(result) {
              var data = lodash.get(result, 'data')
              var lists = lodash.get(data, 'list')

              if (!lodash.isArray(lists)) lists = []

              var firstItem = lists.find(function(item) {
                var deviceNo = lodash.get(item, 'deviceId')
                var channelNo = lodash.get(item, 'channelId')

                return deviceId + '@' + channelId === deviceNo + '@' + channelNo
              })

              if (!firstItem) {
                firstItem = lists.find(function(item) {
                  var status = lodash.get(item, 'status')

                  return !!status
                })
              }

              firstItem = firstItem || lists[0] || null

              self.channelLists = lists

              if (!needInitialValue) return

              self.formModel.channel = firstItem
            })
            .catch(function(error) {
              var isCanceled = lodash.get(error, 'isCanceled')

              if (isCanceled) return

              self.channelLists = []

              self.formModel.channel = null
            })
        },
        remoteMethodForDeviceHandler: function(query) {
          this.keywordsForDevice = query

          this.getDeviceLists(query, false)
        },
        remoteMethodForChannelHandler: function(query) {
          this.keywordsForChannel = query

          this.getChannelLists(query, false)
        },
        focusFoDevicerHandler: function() {
          this.blurForDeviceHandler()
        },
        blurForDeviceHandler: function() {
          var deviceLists = this.deviceLists

          if (lodash.isArray(deviceLists) && !lodash.isEmpty(deviceLists)) return

          this.formModel.device = null
        },
        focusForChannelHandler: function() {
          this.blurForChannelHandler()
        },
        blurForChannelHandler: function() {
          var channelLists = this.channelLists

          if (lodash.isArray(channelLists) && !lodash.isEmpty(channelLists)) return

          this.formModel.channel = null
        },
        playHandler: function(needReserve, needPlayOffline) {
          needReserve = needReserve !== false
          needPlayOffline = needPlayOffline === true

          var canPlay = this.canPlay
          var canPlayOffline = this.canPlayOffline

          if (!canPlay && (!needPlayOffline || !canPlayOffline)) return

          var useRTSP = this.useRTSP
          var isVODMode = this.isVODMode
          var playerType = this.playerType

          var deviceNo = this.deviceNo
          var channelNo = this.channelNo

          var appType = this.appType
          var appStream = this.appStream
          var mediaServerId = this.mediaServerId

          var datetimeLists = this.datetimeLists

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var useWebRTC = null
          var enableH265Player = null

          var linkUrl = location.href
          var params = {
            baseUrl: baseUrl,
            apiPrefix: '',
            deviceId: deviceNo,
            channelId: channelNo,
            needVideoPanel: true
          }

          if (!needReserve) linkUrl = location.origin + location.pathname

          if (useRTSP) {
            params = lodash.merge(params, { appType: appType, appStream: appStream, mediaServerId: mediaServerId })
          } else {
            params = lodash.merge(params, { appType: null, appStream: null, mediaServerId: null })
          }

          if (isVODMode) {
            if (useRTSP) {
              if (lodash.isString(appStream)) {
                // TODO 有待与后端约定一种固定格式，未按此格式的回放是没有拖动、倍速等效果的
                datetimeLists = appStream.split(/_|\|/).slice(-2)

                startDatetime = lodash.get(datetimeLists, '0')
                endDatetime = lodash.get(datetimeLists, '1')
              } else {
                startDatetime = null
                endDatetime = null
              }
            }

            params = lodash.merge(params, { startDatetime: startDatetime, endDatetime: endDatetime })
          } else {
            params = lodash.merge(params, { startDatetime: null, endDatetime: null })
          }

          if (playerType === PLAYER_TYPE_H256) enableH265Player = true
          else if (playerType === PLAYER_TYPE_WEBRTC) useWebRTC = true

          params = lodash.merge(params, { useWebRTC: useWebRTC, enableH265Player: enableH265Player })

          WindowQueryString.openWindowWithSpecifiedData(linkUrl, params, false)
        }
      }
    })

    updatePickerOptions()

    if (isDebugging) window.appInstance = appInstance
  }

  function updatePickerOptions() {
    if (!appInstance) return

    var dayjsInstance = dayjs()

    appInstance.pickerOptions = {
      disabledDate: function(currentDate) {
        return !dayjsInstance.isAfter(currentDate)
      }
    }
  }

  // 开始 监听、获取 进度
  function startListenProgress() {
    stopListenProgress()

    if (useLocalProgress || !isPlayback) return

    // console.log('startListenProgress======')

    var handler = function() {
      var deltaTimestamp = Date.now()

      // console.log('startListenProgress handler======', deltaTimestamp)

      var _progressPromise = progressApi()
        .then(function(result) {
          if (progressPromise !== _progressPromise) return

          var data = +lodash.get(result, 'data') || 0

          if (initialDuration == null) initialDuration = data
          else if (elapsedDraggedDuration === true) {
            var currentProgress = getCurrentProgress()

            initialDuration = data
            elapsedDraggedDuration = +currentProgress.deltaTime || 0
            elapsedDraggedDuration *= 1000
          }

          var elapsedDuration = (data - initialDuration) || 0

          // 20231225 为了消除拖动后的突变情况，拖动后 data 为 0 ，随后一个超大数字返回，理论上不应该出现负数，TODO 有待验证 30 秒的矫正和负数是否正确
          if ((!initialDuration && Math.abs(elapsedDuration) > 30000) || elapsedDuration < 0) {
            // console.log('拖动后的突变=========', data, initialDuration, elapsedDuration)
            initialDuration = data
            elapsedDuration = 0

            // 20240104 长时间暂停会导致流的自动销毁，通过 resume 重启流后，需要重置播放进度
            if (initialDuration) elapsedDraggedDuration = 0
          }

          elapsedDuration += elapsedDraggedDuration
          elapsedDuration = Math.round(elapsedDuration / 1000)

          if (consolelog) console.log('elapsedDuration', elapsedDuration)

          dealProgressBar(elapsedDuration)
        })
        .finally(function() {
          if (progressPromise !== _progressPromise) return

          deltaTimestamp = Date.now() - deltaTimestamp
          deltaTimestamp = 1000 - deltaTimestamp
          deltaTimestamp = Math.max(deltaTimestamp, 0) || 0

          timerId = setTimeout(function(e) {
            handler()
          }, deltaTimestamp)
        })

      progressPromise = _progressPromise
    }

    handler()
  }

  // 停止 监听、获取 进度
  function stopListenProgress() {
    // console.log('stopListenProgress======')
    progressPromise = null

    if (!timerId) return

    clearTimeout(timerId)
    timerId = 0
  }

  // 获取 流 ID
  function getStreamId(stream) {
    stream = stream || streamId

    if (stream) return stream

    if (appStream) stream = appStream
    else if (deviceId && channelId) stream = deviceId + '_' + channelId

    return stream
  }

  // 获取 垃圾 API 调用标志
  function getRubbishApiFlag(needResetFlag) {
    var _needRubbishApiFlag = !appStream || needRubbishApiFlag

    if (needResetFlag !== false) needRubbishApiFlag = false

    return _needRubbishApiFlag
  }

  // 重置 播放刘
  function resetPlayStream() {
    streamId = ''
    initialDuration = null
    progressPromise = null
    elapsedDraggedDuration = 0
    betterStartPlayPromise = null

    streamResult = null
    needRubbishApiFlag = false
  }

  // 接口定义 start
  // 开始 播放
  function startPlayApi() {
    return request({
      method: 'GET',
      url: baseUrl + '/play/start/' + deviceId + '/' + channelId,
      params: { secret: secret }
    }).then(function(result) {
      var data = result.data

      streamId = lodash.get(data, 'stream')
      // console.log('======startPlayApi======')

      return result
    })
  }

  // 停止 播放
  function stopPlayApi() {
    return request({
      method: 'GET',
      url: baseUrl + '/play/stop/' + deviceId + '/' + channelId,
      params: { secret: secret }
    }).then(function(result) {
      // console.log('======stopPlayApi======')
      resetPlayStream()

      return result
    })
  }

  // 获取 代理推流状态
  function getProxyPushStatusApi(needResult) {
    return request({
      method: 'GET',
      url: baseUrl + '/proxy/one',
      params: { app: appType, stream: appStream, secret: secret }
    }).then(function(result) {
      var data = result.data

      var status = lodash.get(data, 'status') // 是否在线
      var enable = lodash.get(data, 'enable') // 是否启用（是否正在推流）

      var isPushingStream = !!(status && enable)

      if (needResult) return result

      return isPushingStream
    })
  }

  // 开始 代理播放
  function startProxyPlayApi(hasStarted) {
    var streamData = lodash.get(streamResult, 'data')

    if (lodash.isPlainObject(streamData) && !lodash.isEmpty(streamData)) {
      streamId = lodash.get(streamData, 'stream')

      if (streamId) return Promise.resolve(streamResult)
    }

    return getProxyPushStatusApi().then(function(isPushingStream) {
      if (isPushingStream || hasStarted === true) return getProxyPushUrlApi()

      return request({
        method: 'GET',
        url: baseUrl + '/proxy/start',
        params: { app: appType, stream: appStream, secret: secret }
      }).then(function(result) {
        var data = result.data

        streamResult = result

        streamId = lodash.get(data, 'stream')
        // console.log('======startProxyPlayApi======')

        return result
      })
    })
  }

  // 获取 代理推流地址
  function getProxyPushUrlApi() {
    return request({
      method: 'GET',
      url: baseUrl + '/proxy/getPlayUrl',
      // url: baseUrl + '/push/getPlayUrl',
      params: { app: appType, stream: appStream, mediaServerId: mediaServerId, secret: secret }
    }).then(function(result) {
      var data = result.data

      streamResult = result

      streamId = lodash.get(data, 'stream')
      // console.log('======getProxyPushUrlApi======')

      return result
    })
  }

  // 停止 代理播放
  function stopProxyPlayApi() {
    return getProxyPushStatusApi().then(function(isPushingStream) {
      if (!isPushingStream) return resetPlayStream()

      return request({
        method: 'GET',
        url: baseUrl + '/proxy/stop',
        params: { app: appType, stream: appStream, secret: secret }
      }).then(function(result) {
        // console.log('======stopProxyPlayApi======')
        resetPlayStream()

        return result
      })
    })
  }

  // 更好的 开始播放
  function betterStartPlay(isForce, isRetry) {
    var startPlayRequest = null

    if (!isForce && betterStartPlayPromise) return betterStartPlayPromise

    if (appStream && !isRetry) {
      if (isPlayback) startPlayRequest = startProxyPlaybackApi()
      else startPlayRequest = startProxyPlayApi()
    } else if (isPlayback) startPlayRequest = startPlaybackApi()
    else startPlayRequest = startPlayApi()

    var _betterStartPlayPromise = startPlayRequest
      .then(function(result) {
        var data = result.data

        streamId = lodash.get(data, 'stream')
        betterStartPlayPromise = _betterStartPlayPromise
        // console.log('======betterStartPlay======')

        return result
      })
      .catch(function(error) {
        if (appStream && !isRetry && deviceId && channelId) {
          appStream = ''

          useWebRTC = !FALSITY_REGEXP.test(queryString.useWebRTC)
          useLocalProgress = !FALSITY_REGEXP.test(queryString.useLocalProgress)

          if (appInstance) appInstance.initializePlayerType()

          updateSpeedOptions()

          return betterStartPlay(true, true)
        }

        resetPlayStream()

        return Promise.reject(error)
      })

    betterStartPlayPromise = _betterStartPlayPromise

    return _betterStartPlayPromise
  }

  // 更好的 停止播放
  function betterStopPlay(stream) {
    var stopPlayRequest = null

    if (isPlayback) stopPlayRequest = stopPlaybackApi(stream)
    else if (stream) stopPlayRequest = stopPlayApi()

    if (stopPlayRequest) {
      stopPlayRequest.then(function(result) {
        // console.log('======betterStopPlay======')
        resetPlayStream()

        return result
      })
    } else stopPlayRequest = Promise.resolve()

    return stopPlayRequest
  }

  // 开始 代理回放
  function startProxyPlaybackApi() {
    var promiseResolve = null
    var promiseReject = null

    var promise = new Promise(function(resolve, reject) {
      promiseResolve = resolve
      promiseReject = reject
    })

    var needStop = !getRubbishApiFlag()
    var stopProxyPlaybackPromise = Promise.resolve()

    if (needStop) stopProxyPlaybackPromise = stopPlaybackApi()

    stopProxyPlaybackPromise.finally(function() {
      return startProxyPlayApi(!needStop)
        .then(function(result) {
          if (USE_ZLM_WVP_MODE) return result

          // 20240709 此处更新倍速会导致视频无法播放？？？
          // throttleUpdateSpeed()

          return result
        })
        .then(promiseResolve)
        .catch(promiseReject)
    })

    return promise
  }

  // 停止 代理回放
  function stopProxyPlaybackApi() {
    return stopProxyPlayApi()
  }

  // 开始 回放
  function startPlaybackApi(stream) {
    var promiseResolve = null
    var promiseReject = null

    var promise = new Promise(function(resolve, reject) {
      promiseResolve = resolve
      promiseReject = reject
    })

    stopPlaybackApi(stream).finally(function() {
      return request({
        method: 'GET',
        url: baseUrl + '/playback/start/' + deviceId + '/' + channelId,
        params: { startTime: begintime, endTime: endtime, secret: secret }
      })
        .then(function(result) {
          var data = result.data

          streamId = lodash.get(data, 'stream')
          // console.log('======startPlaybackApi======')

          throttleUpdateSpeed(void 0, streamId)

          return result
        })
        .then(promiseResolve)
        .catch(promiseReject)
    })

    return promise
  }

  // 停止 回放
  function stopPlaybackApi(stream) {
    stream = getStreamId(stream)

    streamId = ''

    // 20231127 新版流ID格式发生变化，可能跟时间关联，不能手动停止，以免影响其他观看者
    var _startDatetime = startDatetime.format('YYYYMMDDHHmmss')
    var _endDatetime = endDatetime.format('YYYYMMDDHHmmss')
    var _streamId = deviceId + '_' + channelId + '_' + _startDatetime + '_' + _endDatetime

    // 20231212 RTSP 播放模式时仍然可以停止吗??? 如果不可以，请把 null 去掉
    if (appStream === null || stream === _streamId) return Promise.resolve()

    if (appStream) return stopProxyPlaybackApi()

    return request({
      method: 'GET',
      url: baseUrl + '/playback/stop/' + deviceId + '/' + channelId + '/' + stream,
      params: { secret: secret }
    }).then(function(result) {
      // console.log('======stopPlaybackApi======')
      resetPlayStream()

      return result
    })
  }

  // 暂停 代理回放
  function pauseProxyPlaybackApi(needPause) {
    needPause = !!needPause

    return request({
      method: 'GET',
      url: baseUrl + '/proxy/pause',
      params: { app: appType, stream: appStream, pause: needPause, secret: secret }
    }).then(function(result) {
      if (!USE_ZLM_WVP_MODE && !needPause) throttleUpdateSpeed()

      if (needPause) needRubbishApiFlag = needPause

      return result
    })
  }

  // 倍速代理
  function speedProxyApi(speedRate) {
    return request({
      method: 'GET',
      url: baseUrl + '/proxy/speed',
      params: { app: appType, stream: appStream, speed: speedRate, secret: secret }
    })
  }

  // 寻找代理
  function seekProxyApi(seekSecond) {
    return request({
      method: 'GET',
      url: baseUrl + '/proxy/seek',
      params: { app: appType, stream: appStream, seek: seekSecond, secret: secret }
    })
  }

  // 进度代理
  function progressProxyApi(stream) {
    stream = getStreamId(stream)

    return request({
      method: 'GET',
      url: baseUrl + '/play/pts/' + appType + '/' + stream,
      params: { secret: secret }
    })
  }

  // 暂停 回放
  function pausePlaybackApi(stream) {
    stream = getStreamId(stream)

    if (appStream) return pauseProxyPlaybackApi(true)

    return request({
      method: 'GET',
      url: baseUrl + '/playback/pause/' + stream,
      params: { secret: secret }
    })
  }

  // 重启 回放
  // var throttleResumePlaybackApi = resumePlaybackApi
  var throttleResumePlaybackApi = lodash.throttle(resumePlaybackApi, 1000, { leading: true, trailing: true })

  function resumePlaybackApi(stream) {
    stream = getStreamId(stream)

    if (appStream) return pauseProxyPlaybackApi(false)

    return request({
      method: 'GET',
      url: baseUrl + '/playback/resume/' + stream,
      params: { secret: secret }
    }).then(function(result) {
      throttleUpdateSpeed(void 0, stream)

      return result
    })
  }

  // 倍速
  function speedApi(speedRate, stream) {
    stream = getStreamId(stream)

    if (appStream) return speedProxyApi(speedRate)

    return request({
      method: 'GET',
      url: baseUrl + '/playback/speed/' + stream + '/' + speedRate,
      params: { secret: secret }
    })
  }

  // 寻找
  function seekApi(seekSecond, stream) {
    stream = getStreamId(stream)

    if (appStream) return seekProxyApi(seekSecond)

    return request({
      method: 'GET',
      url: baseUrl + '/playback/seek/' + stream + '/' + seekSecond,
      params: { secret: secret }
    })
  }

  // 进度
  function progressApi(stream) {
    stream = getStreamId(stream)

    if (appStream) return progressProxyApi(stream)

    return request({
      method: 'GET',
      url: baseUrl + '/playback/pts/' + stream,
      params: { secret: secret }
    })
  }

  // 云台控制
  function ptzControlApi(command, speed) {
    command = command || 'stop'

    speed = +speed || 60
    speed = Math.max(speed, 10)

    var params = {
      secret: secret,
      command: command,
      zoomSpeed: speed,
      horizonSpeed: speed,
      verticalSpeed: speed
    }

    return request({
      method: 'POST',
      url: baseUrl + '/ptz/control/' + deviceId + '/' + channelId,
      isUniqueRequest: false,
      // data: params,
      params: params
    })
  }

  // 获取 拉流代理 列表，搜索条件暂时无效，有待后端排查
  function getPullStreamProxyListApi(query, online, count, page) {
    if (TRUTH_REGEXP.test(online)) online = true
    else if (FALSITY_REGEXP.test(online)) online = false
    else online = void 0

    page = Math.max(Number.parseInt(page, 10) || 1, 1)
    count = Math.max(Number.parseInt(count, 10) || 1000000, 1000000)

    return request({
      method: 'GET',
      url: baseUrl + '/proxy/list',
      params: {
        query: query,
        online: online,
        page: page,
        count: count
      }
    })
  }

  // 获取 国标设备 列表
  function getNationalStandardEquipmentListApi(count, page) {
    page = Math.max(Number.parseInt(page, 10) || 1, 1)
    count = Math.max(Number.parseInt(count, 10) || 240, 240)

    return request({
      method: 'GET',
      url: baseUrl + '/device/query/devices',
      params: {
        page: page,
        count: count
      }
    })
  }

  // 获取 国标设备通道 列表
  function getNationalStandardEquipmentChannelListApi(deviceId, params) {
    if (lodash.isString(params)) params = { query: params }
    else if (lodash.isSafeInteger(params)) params = { count: params }
    else if (lodash.isBoolean(params)) params = { online: params }
    else if (!lodash.isPlainObject(params)) params = {}

    if (lodash.isPlainObject(deviceId)) {
      params = lodash.merge({}, deviceId, params)

      deviceId = params.deviceId
    }

    delete params.deviceId

    deviceId = deviceId === '' ? void 0 : deviceId

    // 是否在线
    if (TRUTH_REGEXP.test(params.online)) params.online = true
    else if (FALSITY_REGEXP.test(params.online)) params.online = false
    else params.online = void 0

    // false=设备   true=子目录
    if (TRUTH_REGEXP.test(params.channelType)) params.channelType = true
    else if (FALSITY_REGEXP.test(params.channelType)) params.channelType = false
    else params.channelType = void 0

    // 是否直属与设备的目录
    if (TRUTH_REGEXP.test(params.catalogUnderDevice)) params.catalogUnderDevice = true
    else if (FALSITY_REGEXP.test(params.catalogUnderDevice)) params.catalogUnderDevice = false
    else params.catalogUnderDevice = void 0

    params.page = Math.max(Number.parseInt(params.page, 10) || 1, 1)
    params.count = Math.max(Number.parseInt(params.count, 10) || 720, 720)

    params = lodash.pick(params, ['query', 'online', 'channelType', 'catalogUnderDevice', 'page', 'count'])

    return request({
      method: 'GET',
      url: baseUrl + '/device/query/devices/' + deviceId + '/channels',
      params: params
    })
  }
  // 接口定义 end

  // h265 播放处理 start
  function openH265WebPlayer() {
    if (!useH265WebPlayer) return false

    if (useWebRTC || mayBeH265) {
      WindowQueryString.openWindowWithSpecifiedData(location.href, { enableH265Player: true }, false)

      return true
    }

    if (player) {
      if (useWebRTC) player.close()
      else player.destroy()

      player = null
    }

    return true
  }

  function getH265PlayUrl(data) {
    if (useH265WebSocket) {
      h265PlayUrl = lodash.get(data, 'ws_flv.url')
      h265PlayUrl = h265PlayUrl || lodash.get(data, 'ws_flv')

      if (isHttps || !h265PlayUrl) {
        h265PlayUrl = lodash.get(data, 'wss_flv.url')
        h265PlayUrl = h265PlayUrl || lodash.get(data, 'wss_flv')
      }
    } else if (isPlayback && !isHttps) {
      h265PlayUrl = lodash.get(data, 'fmp4.url')
      h265PlayUrl = h265PlayUrl || lodash.get(data, 'fmp4')
    } else {
      h265PlayUrl = lodash.get(data, 'flv.url')
      h265PlayUrl = h265PlayUrl || lodash.get(data, 'flv')

      if (isHttps || !h265PlayUrl) {
        h265PlayUrl = lodash.get(data, 'https_flv.url')
        h265PlayUrl = h265PlayUrl || lodash.get(data, 'https_flv')
      }
    }

    return h265PlayUrl
  }
  // h265 播放处理 end

  // postmate-iframe start
  function play(needMuted) {
    needMuted = needMuted === true

    return new Promise(function(resolve, reject) {
      playH5Stream(void 0, needMuted)
        .then(function() {
          resolve()

          if (!enableH265Player && !useWebRTC && !playerInstance.isPlaying()) playerInstance.play()
        })
        .catch(reject)
    })
  }

  function stop(needPauseApi) {
    var result = stopH5Stream(needPauseApi)

    if (isValidDatetime) dealProgressBar(0)

    return result
  }

  function snapshot(needBlob, needRealSize) {
    if (mayBeH265) {
      return CanvasFamily.getCanvasBlobImage(h5streamCanvasDom).then(function(result) {
        delete result.canvas
        delete result.context

        return result
      })
    }

    return GetAvailableMedia.snapshot(h5streamVideoDom, needBlob, needRealSize)
  }

  function toggleMuted() {
    $gsH5streamControlMuted.triggerHandler('click')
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

    var vSct = mayBeH265 ? simulateCurrentTime : h5streamVideoDom

    dealProgressBar(deltaTime)
    updateElapsedDuration(vSct, deltaTime)

    updateSeek(deltaTime, true)
  }

  function getCurrentProgress() {
    var datetime = ''
    var deltaTime = 0

    if (!isPlayback) return { datetime: datetime, deltaTime: deltaTime }

    deltaTime = $gsH5streamActionElapsedDuration.text()
    deltaTime = calculateDuration(deltaTime)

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

  var refreshTimerId = 0
  function refresh(needReload) {
    if (needReload) return void location.reload()

    if (refreshTimerId) return

    stop()

    refreshTimerId = setTimeout(function(e) {
      refreshTimerId = 0

      playH5Stream()
    }, 1000)
  }

  DSW_HANDSHAKE_MODEL.play = play
  DSW_HANDSHAKE_MODEL.pause = pauseH5Stream
  DSW_HANDSHAKE_MODEL.stop = stop
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.snapshot = snapshot
  DSW_HANDSHAKE_MODEL.fullscreen = fullscreenHandler
  DSW_HANDSHAKE_MODEL.toggleMuted = toggleMuted
  DSW_HANDSHAKE_MODEL.ptzControlApi = ptzControlApi
  DSW_HANDSHAKE_MODEL.updateProgress = updateProgress
  DSW_HANDSHAKE_MODEL.getCurrentProgress = getCurrentProgress
  DSW_HANDSHAKE_MODEL.emitCurrentProgress = emitCurrentProgress
  // postmate-iframe end
})
