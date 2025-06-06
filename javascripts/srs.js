$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var SRS_VHOST_PLACEHOLDER = DSW_CONSTANT.SRS_VHOST_PLACEHOLDER
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = WindowQueryString.getQueryString()

  // https://github.com/ossrs/srs/tree/develop/trunk/research/players
  var src = queryString.playSrc || queryString.src || '' || 'webrtc://r.ossrs.net/live/livestream'

  var isWithHash = !FALSITY_REGEXP.test(queryString.isWithHash)
  var useOriginalSrc = !FALSITY_REGEXP.test(queryString.useOriginalSrc)
  var enableStashBuffer = queryString.enableStashBuffer != null && !FALSITY_REGEXP.test(queryString.enableStashBuffer)

  var url = queryString.url
  var schema = queryString.schema
  var server = queryString.server
  var domain = queryString.domain || queryString.ip
  var vhost = queryString.vhost // 不能随意覆盖、重写
  var port = queryString.port
  var app = queryString.app
  var stream = queryString.stream
  var apiPath = queryString.apiPath

  var eip = queryString.eip
  var path = queryString.path
  var token = queryString.token
  var encrypt = !FALSITY_REGEXP.test(queryString.encrypt)
  var candidate = queryString.candidate
  var autostart = !FALSITY_REGEXP.test(queryString.autostart)

  var params = {
    url: url,
    schema: schema,
    server: server,
    domain: domain,
    vhost: vhost,
    port: port,
    // api: apiPath,
    play: apiPath,
    eip: eip,
    path: path,
    token: token,
    encrypt: encrypt,
    candidate: candidate,
    autostart: autostart
  }

  var paramString = stringify(params)

  var streamUrl = src
  var streamHash = streamUrl.split('#')

  streamUrl = streamHash[0]
  streamHash = streamHash[1] || ''

  var streamSearch = streamUrl.split('?')

  streamUrl = streamSearch[0]
  streamSearch = streamSearch[1] || ''

  streamHash = streamHash ? '#' + streamHash : ''
  streamSearch = WindowQueryString.getQueryString(streamSearch, params)

  streamUrl = WindowQueryString.getLinkUrl(streamUrl, streamSearch) + streamHash

  streamUrl = lodash.trim(streamUrl, '?&#')

  var playUrl = useOriginalSrc ? src : streamUrl

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var hasAudio = !FALSITY_REGEXP.test(queryString.hasAudio)
  var useWebRTC = queryString.useWebRTC != null && !FALSITY_REGEXP.test(queryString.useWebRTC)
  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay) && muted
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)

  // device3--38 2022-08-25T16:41:28 2022-08-25T16:42:09
  startDatetime = startDatetime.replace(TRIM_DATETIME_REGEXP, '')
  endDatetime = endDatetime.replace(TRIM_DATETIME_REGEXP, '')
  startDatetime = dayjs(startDatetime) // 2022-08-25T16:41:54
  endDatetime = dayjs(endDatetime) // 2022-08-25T16:42:19

  var deltaDatetime = endDatetime.diff(startDatetime, 'second') || 0
  var totalDuration = formatDuration(deltaDatetime, 'second')

  var isValidDatetime = startDatetime.isValid() && endDatetime.isValid()
  var begintime = isValidDatetime ? startDatetime.format() : '' // 必须 ISO8601 格式
  var endtime = isValidDatetime ? endDatetime.format() : '' // 必须 ISO8601 格式

  var isPlayback = isValidDatetime
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var isLive = queryString.isLive == null ? !isPlayback : !FALSITY_REGEXP.test(queryString.isLive)

  var srsType = ''

  var player = null
  var needPausePlay = true
  var needForcePausePlay = false
  var createPlayerPromise = null
  var playH5streamPromise = null

  var isPlaying = false
  var isFromEvent = false
  var isMouseDown = false
  var hasHiddenTab = false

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

  var $gsH5streamControlFullscreen = $('#gsH5streamControlFullscreen')
  var $gsH5streamControlFullscreenIcon = $('#gsH5streamControlFullscreenIcon')

  var $gsH5streamControlRefresh = $('#gsH5streamControlRefresh')
  var $gsH5streamControlClose = $('#gsH5streamControlClose')
  // 流媒体控制 end

  var appDom = $app.get(0)
  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoBoxDom = $h5streamVideoBox.get(0)

  initializePlayer()

  function initializePlayer() {
    $h5streamVideo.hide()
    $h5streamVideoBox.hide()

    if (platform.name === IE_NAME) {
      alert('请使用非 IE 内核浏览器进行播放，推荐使用 Chrome 内核浏览器！')

      return
    }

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

      dealPauseIcon(true)
      initializeControlAction()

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

      $h5streamVideoBox.on('click', function(e) {
        // console.log('h5streamVideoBox click')
        e.stopPropagation()
        e.preventDefault()

        togglePlay()
      })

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

      $(window).on('beforeunload', function(e) {
        stopH5Stream()
      })

      if (needCheckVisibilityChange) {
        $document.on('visibilitychange', function(e) {
          if (document.visibilityState === 'hidden') {
            hasHiddenTab = true

            pauseH5Stream()
          } else {
            hasHiddenTab = false

            if (isPlaying) playH5Stream(void 0, false)
          }
        })
      }
    })
  }

  function createPlayer(isForce) {
    var playerPromise = null

    if (isForce) stopH5Stream()
    else if (createPlayerPromise) return createPlayerPromise

    resetElapsedDuration()

    var _player = createNativePlayer()

    if (_player) playerPromise = Promise.resolve(_player)
    else playerPromise = createSrsPlayer()

    var _createPlayerPromise = playerPromise
      .then(function(playerInstance) {
        window.playerInstance = playerInstance
        createPlayerPromise = _createPlayerPromise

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

            if (!muted && hasAudio) {
              if (isFromEvent) {
                if (h5streamVideoDom) h5streamVideoDom.muted = false

                $h5streamVideo.prop('muted', false)
              }

              $h5streamVideo.removeProp('muted')
              $gsH5streamControlMuted.triggerHandler('click', false)
            }

            if (isPlayback) {
              updateElapsedPausedDuration(h5streamVideoDom, false)
              updateElapsedSpeedDuration(h5streamVideoDom, $gsH5streamSelectSpeed.val(), false)
            }

            if (player) startFaceTrack(h5streamVideoDom)
          })
          .on('canplay', function(e) {
            console.log('h5streamVideo canplay')

            if (lodash.isFunction(debouncedTrySwitchWithoutAudio)) {
              debouncedTrySwitchWithoutAudio.cancel()

              debouncedTrySwitchWithoutAudio = null
            }

            if (!muted && hasAudio) {
              if (h5streamVideoDom) h5streamVideoDom.muted = false

              $h5streamVideo.prop('muted', false)
              $gsH5streamControlMuted.triggerHandler('click', false)
            }

            if (isPlayback) updateSpeed()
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

            var elapsedTotalDuration = updateElapsedTotalDuration(h5streamVideoDom, void 0, $gsH5streamSelectSpeed.val())
            elapsedTotalDuration = player ? elapsedTotalDuration : deltaDatetime

            dealProgressBar(elapsedTotalDuration)
          })
          .on('waiting', function(e) {
            console.log('h5streamVideo waiting')

            if (lodash.isFunction(debouncedTrySwitchWithoutAudio)) debouncedTrySwitchWithoutAudio()

            if (!isPlayback) return

            updateElapsedPausedDuration(h5streamVideoDom, false)
            updateElapsedSpeedDuration(h5streamVideoDom, $gsH5streamSelectSpeed.val(), false)
          })
          .on('pause', function(e) {
            // console.log('h5streamVideo pause')
            isPlaying = hasHiddenTab

            pauseH5Stream()
            stopFaceTrack()

            if (!isPlayback) return

            updateElapsedPausedDuration(h5streamVideoDom, false)
            updateElapsedSpeedDuration(h5streamVideoDom, $gsH5streamSelectSpeed.val(), false)
          })
          .on('ended', function(e) {
            // console.log('h5streamVideo ended')
            isPlaying = false

            stopH5Stream()
            stopFaceTrack()
          })
          .on('error', function(e) {
            // console.log('h5streamVideo error')
            isPlaying = false

            stopH5Stream()
            stopFaceTrack()
          })

        $h5streamVideo.prop('muted', 'muted')

        if (controls) $h5streamVideo.prop('controls', 'controls')
        else {
          $h5streamVideo.prop('controls', false)
          $h5streamVideo.removeProp('controls')
        }

        if (autoplay) {
          $h5streamVideo.prop('autoplay', 'autoplay')

          playH5Stream()
        } else if (srsType) {
          $h5streamVideo.prop('autoplay', false)
          $h5streamVideo.removeProp('autoplay')
        } else $h5streamVideo.prop('autoplay', 'autoplay')

        return playerInstance
      })
      .catch(function(error) {
        stopH5Stream()
        createPlayerPromise = null

        return Promise.reject(error)
      })

    createPlayerPromise = _createPlayerPromise

    return createPlayerPromise
  }

  function createSrsPlayer() {
    $h5streamVideo.show()
    $h5streamVideoBox.hide()

    $h5streamVideo = $('#h5streamVideo')
    h5streamVideoDom = $h5streamVideo.get(0)

    return new Promise(function(resolve, reject) {
      try {
        player = new SrsRtcPlayerAsync()

        needPausePlay = needPausePlay && !autoplay
        $h5streamVideo.prop('srcObject', player.stream)

        var playerPromise = player
          .play(playUrl)
          .then(function(session) {
            // console.log('session', session)

            player.session = session

            return player
          })
          .catch(function(error) {
            // console.log('error', error)

            stopH5Stream()

            Promise.reject(error)
          })

        resolve(playerPromise)
      } catch (error) {
        reject(error)
      }
    })
  }

  function createNativePlayer() {
    var parsed = SRS.parseUrl(playUrl)

    var schema = parsed.schema
    var stream = parsed.stream

    var _player = null

    $h5streamVideo.show()
    $h5streamVideoBox.hide()

    $h5streamVideo = $('#h5streamVideo')
    h5streamVideoDom = $h5streamVideo.get(0)

    if (isLive) {
      useWebRTC = useWebRTC || SRS.VALID_WHEP_REGEXP.test(playUrl) || CustomValidator.WEBRTC_PROTOCOL_REGEXP.test(schema)
    }

    // Use H5 native to play mp4.
    if (CustomValidator.checkExtension(stream, 'mp4', isWithHash)) {
      srsType = 'mp4'

      $h5streamVideo.attr('src', playUrl)

      _player = h5streamVideoDom

      needPausePlay = needPausePlay && !autoplay

      playH5Stream(void 0, void 0, true)
    } else if (CustomValidator.checkExtension(stream, 'm3u8', isWithHash)) {
      // Start play HLS.
      // https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8
      if (!Hls.isSupported()) {
        alert('当前浏览器不支持播放该视频格式')

        return
      }

      srsType = 'm3u8'

      _player = new Hls({ debug: consolelog })

      _player.on(Hls.Events.MEDIA_ATTACHED, function(eventName, data) {
        // console.log(Hls.Events.MEDIA_ATTACHED, eventName, data)

        player = _player
        needPausePlay = needPausePlay && !autoplay

        if (autoplay) playH5Stream(void 0, void 0, true)
      })

      _player.loadSource(playUrl)

      _player.attachMedia(h5streamVideoDom)
    } else if (CustomValidator.checkExtension(stream, 'mpd', isWithHash)) {
      // Start play MPEG-DASH.
      // https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd
      srsType = 'mpd'

      _player = dashjs.MediaPlayer().create()

      needPausePlay = needPausePlay && !autoplay

      _player.initialize(h5streamVideoDom, playUrl, autoplay)
    } else if (isLive && useWebRTC) {
      // [web]rtc://localhost:1985/live/livestream[.flv]?[schema=[web]rtc]
      // http://localhost:1985/rtc/v1/whip/?app=live&stream=livestream
      srsType = 'webrtc'

      _player = new SRS.SRSPlayer(playUrl)

      _player.play(h5streamVideoDom).then(function(result) {
        // console.log(srsType, result)

        player = _player
        needPausePlay = needPausePlay && !autoplay

        playH5Stream(void 0, void 0, true)
      })
    } else {
      // http://localhost:8080/live/livestream.(flv|ts)
      var isFLV = CustomValidator.checkExtension(stream, /^(?:flv|ts)$/i, isWithHash)
      // http://localhost:8080/live?app=live&stream=livestream
      var isFakeFLV = CustomValidator.HTTP_PROTOCOL_REGEXP.test(playUrl)

      isFLV = isFLV || isFakeFLV

      if (!isFLV) return

      // Start play HTTP-FLV or HTTP-TS.
      if (!mpegts.getFeatureList().mseLivePlayback) {
        alert('当前浏览器不支持播放该视频格式')

        return
      }

      if (CustomValidator.checkExtension(stream, 'ts', isWithHash)) srsType = 'mpegts' // MPEG2-TS over HTTP
      else {
        if (/^\s*wss?:?\s*$/i.test(schema)) srsType = 'mse' // MPEG2-TS/FLV over WebSocket
        else srsType = 'flv' // HTTP FLV
      }

      // https://github.com/xqq/mpegts.js/blob/master/docs/api.md
      _player = mpegts.createPlayer({
        type: srsType,
        url: playUrl,
        isLive: isLive,
        cors: true,
        withCredentials: false,
        // 20240903 交由播放器自动抉择可能会更快开始播放，有待持续验证、优化
        // hasVideo: true ,
        // hasAudio: hasAudio
      }, {
        enableWorker: false,
        enableWorkerForMSE: false,
        // Enable IO stash buffer.
        // Set to false if you need realtime (minimal latency) for live stream playback,
        // but may stalled if there's network jittering.
        enableStashBuffer: enableStashBuffer,
        stashInitialSize: void 0, // Default is 384KB. Indicate a suitable size can improve video load/seek time.
        isLive: isLive, // Same to isLive in MediaDataSource, ignored if has been set in MediaDataSource structure.
        liveBufferLatencyChasing: isLive, // isLive should also be set to true
        liveBufferLatencyChasingOnPaused: isLive, // Effective only if isLive: true and liveBufferLatencyChasing: true
        liveBufferLatencyMaxLatency: 1.5, // Effective only if isLive: true and liveBufferLatencyChasing: true
        liveBufferLatencyMinRemain: 0.5, // Effective only if isLive: true and liveBufferLatencyChasing: true
        liveSync: isLive, // isLive should also be set to true
        liveSyncMaxLatency: 1.2, // Effective only if isLive: true and liveSync: true
        liveSyncTargetLatency: 0.8, // Effective only if isLive: true and liveSync: true
        liveSyncPlaybackRate: 1.2, // Effective only if isLive: true and liveSync: true
        lazyLoad: true, // Abort the http connection if there's enough data for playback.
        lazyLoadMaxDuration: 60 * 3,
        lazyLoadRecoverDuration: 30,
        deferLoadAfterSourceOpen: true,
        autoCleanupSourceBuffer: false,
        autoCleanupMaxBackwardDuration: 60 * 3,
        autoCleanupMinBackwardDuration: 60 * 2,
        fixAudioTimestampGap: true,
        accurateSeek: false,
        rangeLoadZeroStart: false,
        reuseRedirectedURL: false,
        referrerPolicy: 'no-referrer-when-downgrade'
      })

      _player.attachMediaElement(h5streamVideoDom)

      _player.load()
      // _player.play()

      if (autoplay) {
        player = _player
        needPausePlay = false

        playH5Stream(void 0, void 0, true)
      }
    }

    if (_player) player = _player

    return _player
  }

  function trySwitchWithoutAudio() {
    if (!hasAudio !== 20240903) return false

    WindowQueryString.openWindowWithSpecifiedData(location.href, { hasAudio: false }, false)

    return true
  }

  var debouncedTrySwitchWithoutAudio = lodash.debounce(trySwitchWithoutAudio, 8000, { leading: false, trailing: true })

  function togglePlay() {
    var paused = !h5streamVideoDom || h5streamVideoDom.paused

    isFromEvent = true

    if (paused) playH5Stream(void 0, false)
    else pauseH5Stream()

    return paused
  }

  function playH5Stream(isForce, needMuted, isAutoPlay) {
    // console.log('playH5Stream============================', isForce, needMuted)
    if (playH5streamPromise) return playH5streamPromise

    if (isForce) stopH5Stream()

    dealPlayIcon()

    isForce = isForce || !player
    isAutoPlay = isAutoPlay === true

    var playerPromise = Promise.resolve(player)

    if (isForce || !isAutoPlay) playerPromise = createPlayer(isForce)

    playH5streamPromise = playerPromise
      .then(function(playerInstance) {
        if (needMuted !== false) $h5streamVideo.prop('muted', 'muted')

        if (isPlayback) {
          if (isValidDatetime) {
            updateSpeed()
            updateTransitionDuration()
          }
        }

        try {
          h5streamVideoDom.play()
        } catch(error) {
          // TODO 播放异常
        }

        try {
          if (lodash.isFunction(player.play) && !(player instanceof SRS.SRSPlayer)) player.play()
        } catch(error) {
          // TODO 播放异常
        }

        return playerInstance
      })
      .finally(function() {
        playH5streamPromise = null
        // console.log('playH5Stream============================OK', isForce)
      })

    return playH5streamPromise
  }

  function pauseH5Stream(needStop) {
    // console.log('pauseH5Stream============================', needStop)
    dealPauseIcon(void 0, needStop)

    try {
      h5streamVideoDom.pause()
    } catch(error) {
      // TODO 暂停异常
    }

    try {
      if (lodash.isFunction(player.pause)) player.pause()
    } catch(error) {
      // TODO 暂停异常
    }

    if (isPlayback) {
      if (isValidDatetime) updateTransitionDuration(0)
    }

    if (!player) return

    if (!needStop) return

    if (lodash.isFunction(player.detachMedia)) player.detachMedia()
    else if (lodash.isFunction(player.detachMediaElement)) player.detachMediaElement()

    if (lodash.isFunction(player.close)) player.close()
    else if (lodash.isFunction(player.destroy)) player.destroy()

    player = null
    // resetElapsedDuration()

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
    else {
      if (useWebRTC) screenfull.request(appDom || h5streamVideoDom)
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

  function mouseDownHandler(e) {
    isMouseDown = true

    pauseH5Stream()
    mouseMoveHandler(e)

    $gsH5streamPlayAction.on('mousemove', mouseMoveHandler)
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

    deltaTime = Math.floor(deltaTime)

    dealProgressBar(deltaTime)
    updateElapsedDuration(h5streamVideoDom, deltaTime)

    if (needUpdateSeek) updateSeek(deltaTime, needPlay)
  }

  function mouseUpHandler(e) {
    isMouseDown = false

    mouseMoveHandler(e, true, true)

    $gsH5streamPlayAction.off('mousemove', mouseMoveHandler)
    $gsH5streamPlayAction.off('mouseleave', mouseUpHandler)

    $document.off('mouseup', mouseUpHandler)
  }

  function updateSeek(deltaTime, needPlay) {
    if (!isValidDatetime) return false

    deltaTime = +deltaTime

    if (Number.isNaN(deltaTime)) return false

    var hasH5streamPlayer = !!player

    if (h5streamVideoDom.paused || !hasH5streamPlayer) playH5Stream(void 0, !hasH5streamPlayer)

    deltaTime = Math.min(deltaTime, deltaDatetime)
    deltaTime = Math.floor(deltaTime)

    if (needPlay) {
      setTimeout(function(e) {
        if (!player) return

        seekApi(deltaTime)
        playH5Stream(void 0, false)
      }, 300)
    } else seekApi(deltaTime)

    return true
  }

  function updateSpeed(speed, stream) {
    if (!player || !isValidDatetime) return false

    if (speed == null) speed = $gsH5streamSelectSpeed.val()

    speed = +speed || 1

    speedApi(speed, stream)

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
  }

  function initializeControlAction() {
    // 静音、截图、拍照、录像、云台、全屏、关闭
    $gsH5streamControlAction.on('click', function(e) {
      e.stopPropagation()
    })

    $gsH5streamControlMuted.on('click', function(e, needUpdate) {
      needUpdate = needUpdate !== false

      var isMuted = $h5streamVideo.prop('muted')
      // console.log('needUpdate', needUpdate, isMuted)

      if (needUpdate && hasAudio) {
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
      $gsH5streamControlRecord.remove()
    } else {
      // $gsH5streamControlPTZ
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

  // 接口定义 start
  // 倍速
  function speedApi(speedRate, stream) {}

  // 寻找
  function seekApi(seekSecond, stream) {}
  // 接口定义 end

  // postmate-iframe start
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

  DSW_HANDSHAKE_MODEL.play = playH5Stream
  DSW_HANDSHAKE_MODEL.pause = pauseH5Stream
  DSW_HANDSHAKE_MODEL.stop = stop
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.snapshot = snapshot
  DSW_HANDSHAKE_MODEL.fullscreen = fullscreenHandler
  DSW_HANDSHAKE_MODEL.toggleMuted = toggleMuted
  // postmate-iframe end
})
