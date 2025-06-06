$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var YES_OR_NO_LISTS = DSW_CONSTANT.YES_OR_NO_LISTS

  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var PLAYER_TYPE_WEBRTC = 'webrtc'
  var PLAYER_TYPE_WEBSOCKET = 'websocket'
  var PLAYER_TYPE_WEBSOCKET_TWO = 'websocket-two'
  var PLAYER_TYPE_LISTS = [
    { label: 'WebRTC', value: PLAYER_TYPE_WEBRTC },
    { label: 'WebSocket', value: PLAYER_TYPE_WEBSOCKET },
    { label: 'WebSocketTwo', value: PLAYER_TYPE_WEBSOCKET_TWO }
  ]

  var SOURCE_TYPE_ALL = ''
  var SOURCE_TYPE_H5_STREAM = 'H5_STREAM'
  var SOURCE_TYPE_H5_FILE = 'H5_FILE'
  var SOURCE_TYPE_H5_CLOUD = 'H5_CLOUD'
  var SOURCE_TYPE_H5_CH_GB = 'H5_CH_GB'
  var SOURCE_TYPE_H5_CH_DEV = 'H5_CH_DEV'
  var SOURCE_TYPE_H5_RTMP_PUSH = 'H5_RTMP_PUSH'
  var SOURCE_TYPE_LISTS = [
    { label: '全部', value: SOURCE_TYPE_ALL },
    { label: 'H5_STREAM', value: SOURCE_TYPE_H5_STREAM },
    { label: 'H5_FILE', value: SOURCE_TYPE_H5_FILE },
    { label: 'H5_CLOUD', value: SOURCE_TYPE_H5_CLOUD },
    { label: 'H5_CH_GB', value: SOURCE_TYPE_H5_CH_GB },
    { label: 'H5_CH_DEV', value: SOURCE_TYPE_H5_CH_DEV },
    { label: 'H5_RTMP_PUSH', value: SOURCE_TYPE_H5_RTMP_PUSH }
  ]

  var CUSTOM_TYPE_CAMERA = 'camera'
  var CUSTOM_TYPE_LISTS = [
    {
      label: '摄像机',
      value: CUSTOM_TYPE_CAMERA,
      bOnline: true,
      bEnableAudio: true,
      nType: CUSTOM_TYPE_CAMERA,
      strName: '摄像机',
      strToken: CUSTOM_TYPE_CAMERA
    }
  ]

  var queryString = WindowQueryString.getQueryString()

  var protocol = queryString.protocol || location.protocol
  var ip = queryString.ip || DSW_CONSTANT.h5streamIP
  var port = queryString.port || DSW_CONSTANT.h5streamPort
  var host = queryString.host || ip + ':' + port
  var token = queryString.token || '' // || DSW_CONSTANT.h5streamToken
  var session = queryString.session || DSW_CONSTANT.h5streamSession

  protocol = lodash.trim(protocol, ': ')
  protocol = !protocol || NONE_REGEXP.test(protocol) ? location.protocol : protocol
  protocol = lodash.trim(protocol, ': ')
  protocol += ':'

  var baseUrl = queryString.baseUrl
  var apiPrefix = queryString.apiPrefix

  if (!baseUrl) baseUrl = protocol + '//' + host

  if (apiPrefix == null) apiPrefix = '/api/v1'
  else if (apiPrefix) {
    apiPrefix = lodash.trim(apiPrefix, '/ ')
    apiPrefix = '/' + apiPrefix
  }

  baseUrl = lodash.trimStart(baseUrl, ' ')
  baseUrl = lodash.trimEnd(baseUrl, '/ ')
  baseUrl = baseUrl + apiPrefix
  baseUrl = lodash.trimEnd(baseUrl, '/ ')

  var rootpath = queryString.rootpath || DSW_CONSTANT.h5streamRootpath
  var streamcheck = queryString.streamcheck || DSW_CONSTANT.h5streamCheck
  var buffersize = queryString.buffersize || DSW_CONSTANT.h5streamBuffersize
  var h264cpumode = queryString.h264cpumode
  var streamprofile = queryString.streamprofile || DSW_CONSTANT.h5streamProfile
  var hlsver = queryString.hlsver || DSW_CONSTANT.h5streamHlsver
  var rtcengine = queryString.rtcengine || DSW_CONSTANT.h5streamRtcengine

  streamcheck = String(!FALSITY_REGEXP.test(streamcheck))

  buffersize = Number.parseInt(buffersize, 10) || 0
  buffersize = Math.max(buffersize, 0)
  buffersize = String(buffersize)

  h264cpumode = h264cpumode == null ? DSW_CONSTANT.h5streamH264cpumode : h264cpumode
  h264cpumode = h264cpumode === '' || TRUTH_REGEXP.test(h264cpumode) // !FALSITY_REGEXP.test(h264cpumode)
  h264cpumode = String(h264cpumode)

  if (streamprofile !== 'main' && streamprofile !== 'sub') {
    streamprofile = !FALSITY_REGEXP.test(streamprofile)

    if (streamprofile) streamprofile = 'main'
    else streamprofile = 'sub'
  }

  if (hlsver !== 'v1' && hlsver !== 'v2') {
    hlsver = hlsver != null && !FALSITY_REGEXP.test(hlsver)

    if (hlsver) hlsver = 'v2'
    else hlsver = 'v1'
  }

  if (rtcengine !== 'v1' && rtcengine !== 'v2') {
    rtcengine = rtcengine != null && !FALSITY_REGEXP.test(rtcengine)

    if (rtcengine) rtcengine = 'v2'
    else rtcengine = 'v1'
  }

  var needWebRTC = rtcengine === 'v2'

  var keepWatch = queryString.keepWatch
  keepWatch = keepWatch == null ? false : dayjs(keepWatch)

  if (keepWatch && !keepWatch.isValid()) keepWatch = dayjs()

  var filename = queryString.filename
  var serverpb = TRUTH_REGEXP.test(queryString.serverpb) || !!filename // false=NVR true=h5s
  var showposter = !FALSITY_REGEXP.test(queryString.showposter)
  var startDatetime = filename ? '' : queryString.startDatetime || ''
  var playDatetime = filename ? '' : queryString.playDatetime || ''
  var endDatetime = filename ? '' : queryString.endDatetime || ''

  var useWSTwo = queryString.useWSTwo != null && !FALSITY_REGEXP.test(queryString.useWSTwo) && typeof h5jssdk !== 'undefined' && !!h5jssdk && lodash.isFunction(h5jssdk.H5sPlayerWS2)
  var useWebRTC = needWebRTC || (queryString.useWebRTC != null && !FALSITY_REGEXP.test(queryString.useWebRTC))
  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = String(queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog))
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
  var begintime = isValidDatetime && !filename ? startDatetime.format(ISO8601_DATETIME_FORMAT) : '0' // 必须 ISO8601 格式
  var endtime = isValidDatetime && !filename ? endDatetime.format(ISO8601_DATETIME_FORMAT) : '0' // 必须 ISO8601 格式
  var moveto = void 0

  var beginTime = isValidDatetime && !filename ? startDatetime.format() : '' // 必须 ISO8601 格式
  var endTime = isValidDatetime && !filename ? endDatetime.format() : '' // 必须 ISO8601 格式
  var moveTo = void 0

  if (isValidDatetime && !filename && playDatetime.isValid()) {
    if (playDatetime.isBefore(startDatetime)) playDatetime = startDatetime.clone()
    else if (playDatetime.isAfter(endDatetime)) playDatetime = endDatetime.clone()

    moveto = playDatetime.format(ISO8601_DATETIME_FORMAT)
    moveTo = playDatetime.format()
  } else {
    moveto = void 0
    moveTo = void 0
  }

  var isPlayback = isValidDatetime || serverpb
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var deviceToken = queryString.deviceToken || ''
  var channelToken = queryString.channelToken || ''
  var needVideoPanel = queryString.needVideoPanel != null && !FALSITY_REGEXP.test(queryString.needVideoPanel)

  var sourceType = queryString.sourceType || SOURCE_TYPE_ALL

  sourceType = SOURCE_TYPE_LISTS.find(function(item) {
    return item.value === sourceType
  })

  sourceType = sourceType ? sourceType.value : SOURCE_TYPE_ALL

  var timerId = 0
  var h5streamPlayer = null
  var playbackSessionId = ''

  var isPlaying = false
  var hasPlayed = false
  var isMouseDown = false
  var hasHiddenTab = false
  var isAbruptChange = false
  var previousDeltaTime = -1

  var appInstance = null

  var $document = $(document)
  var $app = $('#app')
  var $h5streamVideo = $('#h5streamVideo')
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

  var $gsH5streamControlProfile = $('#gsH5streamControlProfile')
  var $gsH5streamControlProfileIcon = $('#gsH5streamControlProfileIcon')

  var $gsH5streamControlFullscreen = $('#gsH5streamControlFullscreen')
  var $gsH5streamControlFullscreenIcon = $('#gsH5streamControlFullscreenIcon')

  var $gsH5streamControlRefresh = $('#gsH5streamControlRefresh')
  var $gsH5streamControlClose = $('#gsH5streamControlClose')
  // 流媒体控制 end

  var appDom = $app.get(0)
  var h5streamVideoDom = $h5streamVideo.get(0)

  var pbConfig = {
    begintime: begintime,
    endtime: endtime,
    moveto: moveto, // '2024-05-12T080000+08'
    autoplay: String(autoplay),
    serverpb: String(serverpb),
    showposter: String(showposter),
    filename: filename,
    // userdata: '0',
    userdata: { data: [1, 2, 3] },
    callback: playbackCallback
  }

  var config = {
    videoid: 'h5streamVideo',
    // videodom: h5streamVideoDom,
    consolelog: consolelog,
    protocol: protocol,
    host: host,
    rootpath: rootpath,
    token: token,
    session: session,
    hlsver: hlsver,
    rtcengine: rtcengine,
    streamcheck: streamcheck,
    buffersize: buffersize,
    h264cpumode: h264cpumode,
    streamprofile: streamprofile
  }

  initializeH5streamPlayer()

  function initializeH5streamPlayer() {
    $h5streamVideo.prop('muted', 'muted')
    $gsH5streamPlayAction.hide()

    if (platform.name === IE_NAME) {
      location.href = location.href.replace('/h5stream.html', '/rtmp.html')

      return
    }

    dealPauseIcon(true)
    createH5streamPlayer(true)
    initializeControlAction()
    initializePTZControl()
    initializeVideoPanel()

    if (isPlayback) {
      controls = false

      if (isValidDatetime) {
        dealProgressBar(0)
        bindProgressDrag()

        $gsH5streamPlayAction.show()
        $gsH5streamActionTotalDuration.text(totalDuration)
      } else controls = true
    }

    if (controls) $h5streamVideo.prop('controls', 'controls')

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

    $(window).on('beforeunload', function(e) {
      stopH5Stream()
    })

    if (needCheckVisibilityChange) {
      $document.on('visibilitychange', function(e) {
        if (document.visibilityState === 'hidden') {
          hasHiddenTab = true

          if (isPlayback) pauseH5Stream()
          else stopH5Stream()
        } else {
          hasHiddenTab = false

          if (isPlaying) playH5Stream(void 0, false)
        }
      })
    }

    $gsH5streamActionPlayPause.on('click', function(e) {
      $h5streamVideo.triggerHandler('click')
    })

    $gsH5streamSelectSpeed.on('change', function(e) {
      var speed = $gsH5streamSelectSpeed.val()
      var transitionDuration = +speed ? 1 / speed : 0

      updateSpeed(speed)
      updateTransitionDuration(transitionDuration)
    })

    $gsH5streamControlButtonFullscreen.on('click', function(e) {
      fullscreenHandler()
    })

    $h5streamVideo
      .on('click', function(e) {
        // console.log('h5streamVideo click')
        var paused = h5streamVideoDom.paused

        e.stopPropagation()
        e.preventDefault()

        if (paused) playH5Stream(void 0, false)
        else if (isPlayback) pauseH5Stream()
        else stopH5Stream()
      })
      .on('volumechange ', function(e) {
        // console.log('h5streamVideo volumechange', $h5streamVideo.prop('muted'))
        $gsH5streamControlMuted.triggerHandler('click', false)
      })
      .on('play', function(e) {
        // console.log('h5streamVideo play', $h5streamVideo.prop('currentTime'))
        isPlaying = true
        hasPlayed = true

        clearTimeout(timerId)
        dealPlayIcon()

        if (!h5streamPlayer || isPlayback) playH5Stream(false, !h5streamPlayer)

        if (!muted) {
          $h5streamVideo.prop('muted', false)
          $h5streamVideo.removeProp('muted')
          $gsH5streamControlMuted.triggerHandler('click', false)
        }

        startFaceTrack(h5streamVideoDom)
      })
      .on('pause', function(e) {
        // console.log('h5streamVideo pause')
        isPlaying = hasHiddenTab

        if (isPlayback) pauseH5Stream()
        else stopH5Stream()

        stopFaceTrack()
      })
      .on('ended', function(e) {
        // console.log('h5streamVideo ended')
        isPlaying = false

        stopH5Stream()
        stopFaceTrack()
      })
      .on('error', function(e) {
        // console.log('h5streamVideo error')

        if (useWebRTC && !hasPlayed) return

        isPlaying = false

        stopH5Stream()
        stopFaceTrack()
      })

    if (autoplay) {
      $h5streamVideo.prop('autoplay', 'autoplay')

      playH5Stream()

      setTimeout(function(e) {
        // if (useWebRTC && !isPlayback) $h5streamVideo.triggerHandler('click')
      }, 1000)
    }
  }

  function createH5streamPlayer(needStop) {
    if (isPlayback) {
      if (pbConfig.__The_non_first_play_need_delete_the_moveto_property__) {
        delete pbConfig.moveto
        delete pbConfig.__The_non_first_play_need_delete_the_moveto_property__
      } else if (pbConfig.moveto) {
        dealProgress(pbConfig.moveto)

        pbConfig.__The_non_first_play_need_delete_the_moveto_property__ = true
      } else delete pbConfig.moveto

      config.pbconf = pbConfig
    } else delete config.pbconf

    if (useWebRTC) h5streamPlayer = new H5sPlayerRTC(config)
    else if (useWSTwo) h5streamPlayer = new h5jssdk.H5sPlayerWS2(config)
    else h5streamPlayer = new H5sPlayerWS(config)

    if (isPlayback) {
      h5streamPlayer.connect()

      if (needStop && !autoplay) stopH5Stream()
    }

    return h5streamPlayer
  }

  function playH5Stream(needPlay, needMuted) {
    if (needMuted !== false) $h5streamVideo.prop('muted', 'muted')

    dealPlayIcon()

    if (needPlay !== false && !isPlayback) stopH5Stream()

    if (!h5streamPlayer) createH5streamPlayer()

    if (isPlayback) {
      h5streamPlayer.start()
      h5streamPlayer.resume()

      if (isValidDatetime) {
        updateSpeed()
        updateTransitionDuration()
      }
    } else h5streamPlayer.connect()

    try {
      if (needPlay) h5streamVideoDom.play()
      else if (needPlay !== false) {
        timerId = setTimeout(function(e) {
          h5streamVideoDom.play()
        }, 3000)
      }
    } catch(error) {
      // TODO 播放异常
    }
  }

  function pauseH5Stream(needStop) {
    clearTimeout(timerId)

    dealPauseIcon(void 0, needStop)

    try {
      h5streamVideoDom.pause()
    } catch(error) {
      // TODO 暂停异常
    }

    if (isPlayback) {
      if (isValidDatetime) updateTransitionDuration(0)

      if (h5streamPlayer) h5streamPlayer.pause()

      if (!needStop) return

      previousDeltaTime = -1
    }

    if (!h5streamPlayer) return

    h5streamPlayer.disconnect()
    h5streamPlayer = null

    if (lodash.isFunction(window.gc)) window.gc()
  }

  function stopH5Stream() {
    return pauseH5Stream(true)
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
    else screenfull.request(appDom || h5streamVideoDom)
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
    isMouseDown = true

    pauseH5Stream()
    throttleMouseMoveHandler(e)

    $gsH5streamPlayAction.on('mousemove', throttleMouseMoveHandler)
    $gsH5streamPlayAction.one('mouseleave', mouseUpHandler)

    $document.one('mouseup', mouseUpHandler)
  }

  function mouseMoveHandler(e, needUpdateSeek) {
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

    dealProgressBar(deltaTime)

    if (needUpdateSeek) updateSeek(deltaTime)
  }

  function mouseUpHandler(e) {
    isMouseDown = false

    mouseMoveHandler(e, true)

    if (lodash.isFunction(throttleMouseMoveHandler.cancel)) throttleMouseMoveHandler.cancel()

    $gsH5streamPlayAction.off('mousemove', throttleMouseMoveHandler)
    $gsH5streamPlayAction.off('mouseleave', mouseUpHandler)

    $document.off('mouseup', mouseUpHandler)
  }

  function updateSeek(deltaTime) {
    if (!isValidDatetime) return false

    deltaTime = +deltaTime

    if (Number.isNaN(deltaTime)) return false

    var hasH5streamPlayer = !!h5streamPlayer

    if (h5streamVideoDom.paused || !hasH5streamPlayer) playH5Stream(void 0, !hasH5streamPlayer)

    deltaTime = Math.min(deltaTime, deltaDatetime)
    deltaTime = Math.floor(deltaTime)

    if (hasH5streamPlayer) h5streamPlayer.seek(deltaTime)
    else {
      setTimeout(function(e) {
        if (!h5streamPlayer) return

        h5streamPlayer.seek(deltaTime)
        // h5streamPlayer.moveto('2024-05-12T080000+08')
      }, 1000)
    }

    return true
  }

  function updateSpeed(speed) {
    if (!h5streamPlayer || !isValidDatetime) return false

    if (speed == null) speed = $gsH5streamSelectSpeed.val()

    speed = +speed || 1

    h5streamPlayer.speed(speed)

    return true
  }

  function playbackCallback(e, userdata) {
    var event = JSON.parse(e)

    if (consolelog === 'true') console.log(event)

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

  function initializeControlAction() {
    // 静音、截图、拍照、录像、云台、切换、码流、全屏、刷新、关闭
    $gsH5streamControlAction.on('click', function(e) {
      e.stopPropagation()
    })

    $gsH5streamControlMuted.on('click', function(e, needUpdate) {
      needUpdate = needUpdate !== false

      var isMuted = $h5streamVideo.prop('muted')

      if (needUpdate) {
        if (isMuted) {
          $h5streamVideo.prop('muted', false)
          $h5streamVideo.removeProp('muted')
        } else $h5streamVideo.prop('muted', 'muted')
      }

      isMuted = $h5streamVideo.prop('muted')

      if (isMuted) {
        $gsH5streamControlMuted.attr('title', '关闭静音')
        $gsH5streamControlMutedIcon.removeClass('fa-volume-high').addClass('fa-volume-xmark')
      } else {
        $gsH5streamControlMuted.attr('title', '开启静音')
        $gsH5streamControlMutedIcon.removeClass('fa-volume-xmark').addClass('fa-volume-high')
      }
    })
    $gsH5streamControlMuted.triggerHandler('click', false)

    $gsH5streamControlSnapshot.on('click', function(e) {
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

    $gsH5streamControlProfile.on('click', function(e, needCheck) {
      needCheck = needCheck !== false

      if (needCheck) {
        if (config.streamprofile === 'main') config.streamprofile = 'sub'
        else config.streamprofile = 'main'
      }

      if (config.streamprofile === 'main') {
        $gsH5streamControlProfile.attr('title', '主码流')
        $gsH5streamControlProfileIcon.removeClass('fa-chain-broken').addClass('fa-chain')
      } else {
        $gsH5streamControlProfile.attr('title', '辅码流')
        $gsH5streamControlProfileIcon.removeClass('fa-chain').addClass('fa-chain-broken')
      }

      if (!needCheck) return

      stopH5Stream()

      setTimeout(function(e) {
        playH5Stream(void 0, false)
      }, 100)
    })
    $gsH5streamControlProfile.triggerHandler('click', false)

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
            isVODMode: isPlayback,
            useRemote: false,
            keywords: '',
            sourceType: sourceType,
            playerType: '',
            // 默认是获取，由于有些设备SDK如果有离线设备的话获取在线状态比较慢，可以设置为false 加速该API
            needCheckOnline: '',
            onlineStatus: '',
            device: null,
            channel: null,
            datetimeLists: [beginTime, endTime]
          },

          formRules: {},

          pickerOptions: {}
        }
      },
      computed: {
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
        sourceType: function() {
          var formModel = this.formModel

          var sourceType = formModel.sourceType

          return sourceType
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
        needCheckOnline: function() {
          var formModel = this.formModel

          var needCheckOnline = formModel.needCheckOnline

          return needCheckOnline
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
        deviceToken: function() {
          var device = this.device

          var deviceToken = lodash.get(device, 'strToken', null)

          return deviceToken
        },
        channelToken: function() {
          var channel = this.channel

          var channelToken = lodash.get(channel, 'strToken', null)

          return channelToken
        },
        canPlay: function() {
          var isVODMode = this.isVODMode
          var needCheckOnline = this.needCheckOnline

          var device = this.device
          var channel = this.channel

          var datetimeLists = this.datetimeLists

          var deviceOnline = lodash.get(device, 'bOnline')
          var channelOnline = lodash.get(channel, 'bOnline')
          var channelDisabled = lodash.get(channel, 'bDisable')

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var canPlay = false

          if (channel && !channelDisabled && (FALSITY_REGEXP.test(needCheckOnline) || (deviceOnline && channelOnline))) {
            if (isVODMode) {
              if (startDatetime && startDatetime !== endDatetime) canPlay = true
              else canPlay = false
            } else canPlay = true
          }

          return canPlay
        },
        canPlayOffline: function() {
          var canPlay = this.canPlay
          var isVODMode = this.isVODMode

          var channel = this.channel

          var datetimeLists = this.datetimeLists

          var channelDisabled = lodash.get(channel, 'bDisable')

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var canPlayOffline = false

          if (canPlay || !channel || channelDisabled) return canPlayOffline

          if (isVODMode) {
            if (startDatetime && startDatetime !== endDatetime) canPlayOffline = true
            else canPlayOffline = false
          } else canPlayOffline = true

          return canPlayOffline
        }
      },
      watch: {
        useRemote: function(val, oldVal) {
          this.keywordsForDevice = ''
          this.keywordsForChannel = ''

          if (val) return

          this.refreshDeviceChannelLists()
        },
        sourceType: function(val, oldVal) {
          this.refreshDeviceChannelLists(!val, true)
        },
        needCheckOnline: function(val, oldVal) {
          this.refreshDeviceChannelLists()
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
        this.YES_OR_NO_LISTS = YES_OR_NO_LISTS

        this.PLAYER_TYPE_LISTS = PLAYER_TYPE_LISTS
        this.SOURCE_TYPE_LISTS = SOURCE_TYPE_LISTS

        this.initializePlayerType()

        this.getDeviceLists()
      },
      methods: {
        initializePlayerType: function() {
          var formModel = this.formModel

          if (useWebRTC) formModel.playerType = PLAYER_TYPE_WEBRTC
          else if (useWSTwo) formModel.playerType = PLAYER_TYPE_WEBSOCKET_TWO
          else formModel.playerType = PLAYER_TYPE_WEBSOCKET
        },
        refreshDeviceChannelLists: function(needUpdateDevice, needUpdateChannel) {
          needUpdateDevice = needUpdateDevice !== false
          needUpdateChannel = needUpdateChannel === true

          if (needUpdateDevice) {
            this.getDeviceLists()

            if (needUpdateChannel) this.getChannelLists()

            return
          }

          this.getChannelLists()
        },
        getDeviceLists: function(needInitialValue) {
          var sourceType = this.sourceType

          if (sourceType) this.getChannelLists(needInitialValue)
          else this.getDeviceListApi(needInitialValue)
        },
        getChannelLists: function(needInitialValue) {
          var sourceType = this.sourceType
          var deviceToken = this.deviceToken

          if (sourceType) this.getSourceListApi(needInitialValue)
          else if (deviceToken === CUSTOM_TYPE_CAMERA) this.getCameraSourceListApi(needInitialValue)
          else this.getDeviceSourceListApi(needInitialValue)
        },
        getSourceListApi: function(needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var sourceType = this.sourceType
          var needCheckOnline = this.needCheckOnline

          getSourceListApi(sourceType, void 0, needCheckOnline)
            .then(function(result) {
              var data = lodash.get(result, 'src')

              var lists = data

              if (!lodash.isArray(lists)) lists = []

              self.channelLists = lists

              if (!needInitialValue) return

              var firstItem = getFirstItem(lists)

              self.formModel.channel = firstItem
            })
            .catch(function(error) {
              var isCanceled = lodash.get(error, 'isCanceled')

              if (isCanceled) return

              self.channelLists = []

              self.formModel.channel = null
            })
        },
        getCameraSourceListApi: function(needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          getCameraSourceListApi()
            .then(function(result) {
              var data = lodash.get(result, 'src')

              var lists = data

              if (!lodash.isArray(lists)) lists = []

              self.channelLists = lists

              if (!needInitialValue) return

              var firstItem = getFirstItem(lists)

              self.formModel.channel = firstItem
            })
            .catch(function(error) {
              var isCanceled = lodash.get(error, 'isCanceled')

              if (isCanceled) return

              self.channelLists = []

              self.formModel.channel = null
            })
        },
        getDeviceListApi: function(needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var needCheckOnline = this.needCheckOnline

          getDeviceListApi(void 0, needCheckOnline)
            .then(function(result) {
              var data = lodash.get(result, 'dev')

              var lists = data

              if (!lodash.isArray(lists)) lists = []

              lists = CUSTOM_TYPE_LISTS.concat(lists)

              self.deviceLists = lists
              self.keywordsForChannel = ''

              if (!needInitialValue) return

              var firstItem = getFirstItem(lists, true)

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
        getDeviceSourceListApi: function(needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var deviceToken = this.deviceToken
          var needCheckOnline = this.needCheckOnline

          getDeviceSourceListApi(deviceToken, needCheckOnline)
            .then(function(result) {
              var data = lodash.get(result, 'src')

              var lists = data

              if (!lodash.isArray(lists)) lists = []

              self.channelLists = lists

              if (!needInitialValue) return

              var firstItem = getFirstItem(lists)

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

          this.getDeviceLists(false)
        },
        remoteMethodForChannelHandler: function(query) {
          this.keywordsForChannel = query

          this.getChannelLists(false)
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

          // TODO 根据 sourceType 对 filename 进行处理
          var isVODMode = this.isVODMode
          var sourceType = this.sourceType
          var playerType = this.playerType

          var deviceToken = this.deviceToken
          var channelToken = this.channelToken

          var datetimeLists = this.datetimeLists

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var useWSTwo = null
          var useWebRTC = null

          var linkUrl = location.href
          var params = {
            protocol: protocol,
            host: host,
            apiPrefix: apiPrefix,
            token: channelToken,
            session: session,
            sourceType: sourceType,
            deviceToken: deviceToken,
            channelToken: channelToken,
            needVideoPanel: true
          }

          if (!needReserve) linkUrl = location.origin + location.pathname

          if (isVODMode) {
            params = lodash.merge(params, { startDatetime: startDatetime, endDatetime: endDatetime })
          } else {
            params = lodash.merge(params, { startDatetime: null, endDatetime: null })
          }

          if (playerType === PLAYER_TYPE_WEBRTC) useWebRTC = true
          else if (playerType === PLAYER_TYPE_WEBSOCKET_TWO) useWSTwo = true

          params = lodash.merge(params, { useWSTwo: useWSTwo, useWebRTC: useWebRTC })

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

  function getFirstItem(lists, isDevice) {
    isDevice = isDevice === true

    if (!lodash.isArray(lists)) lists = []

    var firstItem = null

    if (isDevice) {
      var splitedToken = splitToken()

      firstItem = lists.find(function(item) {
        var strToken = lodash.get(item, 'strToken')

        return splitedToken.deviceToken === strToken
      })
    } else {
      firstItem = lists.find(function(item) {
        var strToken = lodash.get(item, 'strToken')

        return token === strToken
      })

      if (!firstItem) {
        firstItem = lists.find(function(item) {
          var bOnline = lodash.get(item, 'bOnline')
          var bDisable = lodash.get(item, 'bDisable')

          return !!bOnline && !bDisable
        })
      }

      if (!firstItem) {
        firstItem = lists.find(function(item) {
          var bDisable = lodash.get(item, 'bDisable')

          return !bDisable
        })
      }
    }

    if (!firstItem) {
      firstItem = lists.find(function(item) {
        var bOnline = lodash.get(item, 'bOnline')

        return !!bOnline
      })
    }

    firstItem = firstItem || lists[0] || null

    return firstItem
  }

  function splitToken(accessToken) {
    accessToken = accessToken == null ? channelToken || token : accessToken
    accessToken = String(accessToken)

    // TODO token 拆分规则有待与后端商榷，实验室暂定两个及以上的中划线为分隔符
    var tokenLists = accessToken.split(/(-{2,})/)

    var _deviceToken = tokenLists.slice(0, -2)
    var _channelToken = accessToken || channelToken

    _deviceToken = _deviceToken.join('') || deviceToken || accessToken

    return { token: token, accessToken: accessToken, deviceToken: _deviceToken, channelToken: _channelToken }
  }

  // 接口定义 start
  // 统一 响应
  function unifyResponse(result) {
    var bStatus = lodash.get(result, 'bStatus')
    var strCode = lodash.get(result, 'strCode')

    if (bStatus !== false) return Promise.resolve(result)

    var error = new Error(strCode)

    return Promise.reject(error)
  }

  // 云台控制
  function ptzControlApi(action, speed) {
    action = action || 'stop'

    speed = +speed || 0.6
    speed = Math.max(speed, 0.1)

    return request({
      method: 'GET',
      url: baseUrl + '/Ptz',
      isUniqueRequest: false,
      params: {
        speed: speed,
        action: action,
        token: token,
        session: session
      }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 源 列表, H5_STREAM/H5_FILE/H5_CLOUD/H5_ONVIF/H5_RTMP_PUSH/H5_CH_DEV/H5_CH_GB
  function getSourceListApi(type, token, getonline, needDevice) {
    needDevice = needDevice !== false

    if (lodash.isBoolean(token)) {
      getonline = token
      token = void 0
    } else if (lodash.isBoolean(type)) {
      getonline = type
      type = void 0
    }

    if (TRUTH_REGEXP.test(getonline)) getonline = true
    else if (FALSITY_REGEXP.test(getonline)) getonline = false
    else getonline = void 0

    var path = '/GetSrcWithoutDevice'
    var params = { session: session }

    if (needDevice) {
      path = '/GetSrc'
      params = lodash.merge(params, { type: type, token: token, getonline: getonline })
    }

    return request({
      method: 'GET',
      url: baseUrl + path,
      params: params
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 摄像头源 列表
  function getCameraSourceListApi() {
    return request({
      method: 'GET',
      url: baseUrl + '/GetSrcCamera',
      params: { session: session }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 设备 列表
  function getDeviceListApi(token, getonline) {
    if (lodash.isBoolean(token)) {
      getonline = token
      token = void 0
    }

    if (TRUTH_REGEXP.test(getonline)) getonline = true
    else if (FALSITY_REGEXP.test(getonline)) getonline = false
    else getonline = void 0

    return request({
      method: 'GET',
      url: baseUrl + '/GetDevice',
      params: {
        token: token,
        session: session,
        getonline: getonline
      }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 设备源 列表
  function getDeviceSourceListApi(token, getonline) {
    if (lodash.isBoolean(token)) {
      getonline = token
      token = void 0
    }

    if (TRUTH_REGEXP.test(getonline)) getonline = true
    else if (FALSITY_REGEXP.test(getonline)) getonline = false
    else getonline = void 0

    return request({
      method: 'GET',
      url: baseUrl + '/GetDeviceSrc',
      params: {
        token: token,
        session: session,
        getonline: getonline
      }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 国标设备 列表
  function getNationalStandardDeviceListApi(token) {
    return request({
      method: 'GET',
      url: baseUrl + '/GetGbDevice',
      params: { token: token, session: session }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 国标设备源 列表
  function getNationalStandardDeviceSourceListApi(token) {
    return request({
      method: 'GET',
      url: baseUrl + '/GetGbDeviceSrc',
      params: { token: token, session: session }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 云级联设备 列表
  function getCloudCascadeDeviceListApi() {
    return request({
      method: 'GET',
      url: baseUrl + '/GetCloudDevice',
      params: { session: session }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }

  // 获取 云级联设备源 列表
  function getCloudCascadeDeviceSourceListApi(token) {
    return request({
      method: 'GET',
      url: baseUrl + '/GetCloudDeviceSrc',
      params: { token: token, session: session }
    }).then(function(result) {
      return unifyResponse(result)
    })
  }
  // 接口定义 end

  // postmate-iframe start
  function play(needMuted) {
    needMuted = needMuted === true

    playH5Stream(void 0, needMuted)
  }

  function stop() {
    var result = stopH5Stream()

    if (isValidDatetime) dealProgressBar(0)

    return result
  }

  function snapshot(needBlob, needRealSize) {
    return GetAvailableMedia.snapshot(h5streamVideoDom, needBlob, needRealSize)
  }

  function toggleMuted() {
    $gsH5streamControlMuted.triggerHandler('click')
  }

  function updateProgress(deltaTime) {
    if (!isPlayback || !isValidDatetime) return

    var datetime = null

    if (!lodash.isFinite(deltaTime)) {
      datetime = dayjs(deltaTime)

      if (!datetime.isValid()) return

      deltaTime = datetime.diff(startDatetime, 'second')
    }

    deltaTime = Math.floor(deltaTime)

    if (Number.isNaN(deltaTime) || deltaTime < 0) return

    isAbruptChange = true

    dealProgressBar(deltaTime)
    updateElapsedDuration(h5streamVideoDom, deltaTime)

    updateSeek(deltaTime, true)
  }

  function getCurrentProgress() {
    var datetime = ''
    var deltaTime = 0

    if (!isPlayback || !isValidDatetime) return { datetime: datetime, deltaTime: deltaTime }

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
