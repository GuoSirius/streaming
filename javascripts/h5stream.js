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

  var ONLINE_STATUS_LISTS = DSW_CONSTANT.ONLINE_STATUS_LISTS

  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = WindowQueryString.getQueryString()

  var protocol = queryString.protocol || location.protocol
  var ip = queryString.ip || DSW_CONSTANT.h5streamIP
  var port = queryString.port || DSW_CONSTANT.h5streamPort
  var host = queryString.host || ip + ':' + port
  var token = queryString.token || DSW_CONSTANT.h5streamToken
  var session = queryString.session || DSW_CONSTANT.h5streamSession

  protocol = lodash.trim(protocol, ': ')
  protocol = !protocol || NONE_REGEXP.test(protocol) ? location.protocol : protocol
  protocol = lodash.trim(protocol, ': ')
  protocol += ':'

  var baseUrl = protocol + '//' + host
  var apiPrefix = queryString.apiPrefix

  if (apiPrefix == null) apiPrefix = '/api/v1'
  if (apiPrefix) apiPrefix = lodash.trim(apiPrefix, '/ ')

  baseUrl = lodash.trimStart(baseUrl, ' ')
  baseUrl = lodash.trimEnd(baseUrl, '/ ')
  baseUrl = baseUrl + '/' + apiPrefix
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

  if (isValidDatetime && !filename && playDatetime.isValid()) {
    if (playDatetime.isBefore(startDatetime)) playDatetime = startDatetime.clone()
    else if (playDatetime.isAfter(endDatetime)) playDatetime = endDatetime.clone()

    moveto = playDatetime.format(ISO8601_DATETIME_FORMAT)
  } else moveto = void 0

  var isPlayback = isValidDatetime || serverpb
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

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
        canPlay: function() {
          var isVODMode = this.isVODMode

          var device = this.device
          var channel = this.channel

          var datetimeLists = this.datetimeLists

          var deviceOnLine = lodash.get(device, 'bOnline')
          var channelStatus = lodash.get(channel, 'bOnline')

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var canPlay = false

          if (deviceOnLine && channelStatus) {
            if (isVODMode) {
              if (startDatetime && startDatetime !== endDatetime) canPlay = true
              else canPlay = false
            } else canPlay = true
          }

          return canPlay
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

          this.refreshDeviceChannelLists(!val)
        },
        useRemote: function(val, oldVal) {
          this.keywordsForDevice = ''
          this.keywordsForChannel = ''

          if (val) return

          this.refreshDeviceChannelLists(false)
        },
        onlineStatus: function(val, oldVal) {
          this.refreshDeviceChannelLists(false)
        },
        device: function(val, oldVal) {
          console.log('formModel.device', val, oldVal)

          this.getChannelLists()
        },
        channel: function(val, oldVal) {
          console.log('formModel.channel', val, oldVal)
        }
      },
      created: function() {
        this.ONLINE_STATUS_LISTS = ONLINE_STATUS_LISTS

        this.getDeviceLists()
      },
      methods: {
        refreshDeviceChannelLists: function(needUpdateDevice) {
          needUpdateDevice = needUpdateDevice !== false

          if (needUpdateDevice) this.getDeviceLists()

          this.getChannelLists()
        },
        getDeviceLists: function(query, needInitialValue) {
          this.getDeviceListApi(query, needInitialValue)
        },
        getChannelLists: function(query, needInitialValue) {
          this.getDeviceSourceListApi(query, needInitialValue)
        },
        getDeviceListApi: function(query, needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var onlineStatus = this.onlineStatus
          var keywordsForDevice = this.keywordsForDevice

          query = query || keywordsForDevice

          getDeviceListApi()
            .then(function(result) {
              var data = lodash.get(result, 'data')
              var lists = lodash.get(data, 'list')

              if (!lodash.isArray(lists)) lists = []

              var firstItem = lists.find(function(item) {
                var deviceNo = lodash.get(item, 'deviceId')

                return deviceId === deviceNo
              })

              firstItem = firstItem || lists[0] || null

              self.deviceLists = lists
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
        getDeviceSourceListApi: function(query, needInitialValue) {
          var self = this

          needInitialValue = needInitialValue !== false

          var deviceNo = this.deviceNo
          var onlineStatus = this.onlineStatus
          var keywordsForChannel = this.keywordsForChannel

          query = query || keywordsForChannel

          getDeviceSourceListApi(deviceNo, { query: query, online: onlineStatus })
            .then(function(result) {
              var data = lodash.get(result, 'data')
              var lists = lodash.get(data, 'list')

              if (!lodash.isArray(lists)) lists = []

              var firstItem = lists.find(function(item) {
                var deviceNo = lodash.get(item, 'deviceId')
                var channelNo = lodash.get(item, 'channelId')

                return deviceId + '@' + channelId === deviceNo + '@' + channelNo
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
        playHandler: function(needReserve) {
          needReserve = needReserve !== false

          var canPlay = this.canPlay

          if (!canPlay) return

          var isVODMode = this.isVODMode

          var deviceNo = this.deviceNo
          var channelNo = this.channelNo

          var datetimeLists = this.datetimeLists

          var startDatetime = lodash.get(datetimeLists, '0')
          var endDatetime = lodash.get(datetimeLists, '1')

          var linkUrl = location.href
          var params = { baseUrl: baseUrl, apiPrefix: '', deviceId: deviceNo, channelId: channelNo }

          if (!needReserve) linkUrl = location.origin + location.pathname

          if (isVODMode) {
            params = lodash.merge(params, { startDatetime: startDatetime, endDatetime: endDatetime })
          } else {
            params = lodash.merge(params, { startDatetime: null, endDatetime: null })
          }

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

  // 接口定义 start
  // 云台控制
  function ptzControlApi(action, speed) {
    action = action || 'stop'

    speed = +speed || 0.6
    speed = Math.max(speed, 0.1)

    return request({
      method: 'GET',
      url: baseUrl + '/Ptz',
      params: {
        speed: speed,
        action: action,
        token: token,
        session: session
      }
    })
  }

  window.getDeviceListApi = getDeviceListApi
  window.getSourceListApi = getSourceListApi
  window.getDeviceSourceListApi = getDeviceSourceListApi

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
    })
  }

  // 获取 源 列表
  function getSourceListApi(type, token, getonline) {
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

    return request({
      method: 'GET',
      url: baseUrl + '/GetSrc',
      params: {
        type: type,
        token: token,
        session: session,
        getonline: getonline
      }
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
