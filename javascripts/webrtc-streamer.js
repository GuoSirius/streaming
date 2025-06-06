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
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = WindowQueryString.getQueryString()

  // turnserver -v -f -r $(curl -s ifconfig.me):3478 -a -o -c /etc/coturn/turnserver.conf
  // docker run -idt -v /etc/coturn/turnserver.conf:/etc/coturn/turnserver.conf --mount type=tmpfs,destination=/var/lib/coturn -e DETECT_EXTERNAL_IP=yes -e DETECT_RELAY_IP=yes -e DETECT_EXTERNAL_IPV6=yes -e DETECT_RELAY_IPV6=yes --network=host --name coturn coturn/coturn -n --log-file=stdout --external-ip='$(detect-external-ip --ipv6)' --relay-ip='$(detect-external-ip --ipv6)' -c /etc/coturn/turnserver.conf
  // docker run -idt --network=host --name webrtc-streamer mpromonet/webrtc-streamer -o -vvvvv -a0 -N100 -H 0.0.0.0:18888 -R 0:65535 -T0.0.0.0:3479 -tturn:turn@$(curl -s ifconfig.me):3479 -S0.0.0.0:3478 -s$(curl -s ifconfig.me):3478 -C /app/config.json -n DSW -u rtsp://admin:dsw6395530@10.74.1.72
  // upnpc -r 18888 tcp 3478 tcp 3478 udp
  // docker run --rm -idt -v /etc/rtsp-simple-server/rtsp-simple-server.yml:/rtsp-simple-server.yml --network=host --name=rtsp-simple-server aler9/rtsp-simple-server
  // ffmpeg -f gdigrab -i desktop -offset_x 0 -offset_y 0 -video_size 1920*1080 -vcodec libx264 -preset:v ultrafast -tune:v zerolatency -f rtsp  rtsp://10.74.1.18/live/gzc-demo
  var rtspUrl = queryString.rtspUrl || 'rtsp://admin:dsw6395530@10.74.1.72'
  var audioUrl = queryString.audioUrl
  var webrtcUrl = queryString.webrtcUrl || '//10.74.1.16:18888' || 'https://webrtc-streamer-mpromonet.cloud.okteto.net'
  var webrtcOptions = queryString.webrtcOptions || 'rtptransport=tcp&timeout=60'

  var janusUrl = queryString.janusUrl || 'https://janus.conf.meetecho.com/janus'
  var jitsiUrl = queryString.jitsiUrl || 'meet.jit.si'

  var toJoinRoomId = queryString.toJoinRoomId
  var displayName = queryString.displayName
  var username = queryString.username
  var password = queryString.password

  displayName = displayName || username
  username = username || displayName

  // width: 1280 height: 720
  webrtcOptions = parse(webrtcOptions)
  webrtcOptions = lodash.merge({ rtptransport: 'tcp', timeout: 60 }, webrtcOptions)
  webrtcOptions = stringify(webrtcOptions)

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var hasAudio = !!audioUrl
  var useWebRTC = !FALSITY_REGEXP.test(queryString.useWebRTC)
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

  var player = null
  var evnetBus = null
  var jitsiPublisher = null
  var janusPublisher = null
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

  var publishConfig = {
    video: rtspUrl,
    audio: audioUrl,
    options: webrtcOptions
  }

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

    createPublisher()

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
        destroyPublisher()
      })

      if (needCheckVisibilityChange) {
        $document.on('visibilitychange', function(e) {
          if (document.visibilityState === 'hidden') {
            hasHiddenTab = true

            pauseH5Stream()
          } else {
            hasHiddenTab = false

            if (isPlaying) playH5Stream()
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

    playerPromise = createWebRTCStreamer()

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

            if (!useWebRTC) return

            if (player) startFaceTrack(h5streamVideoDom)
          })
          .on('canplay', function(e) {
            // console.log('h5streamVideo canplay')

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
            // console.log('h5streamVideo waiting')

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

            if (!useWebRTC) return

            isPlaying = false

            stopH5Stream()
            stopFaceTrack()
          })
          .on('error', function(e) {
            // console.log('h5streamVideo error')

            if (!useWebRTC) return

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
        } else {
          $h5streamVideo.prop('autoplay', false)
          $h5streamVideo.removeProp('autoplay')
        }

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

  function createWebRTCStreamer() {
    $h5streamVideo.show()
    $h5streamVideoBox.hide()

    $h5streamVideo = $('#h5streamVideo')
    h5streamVideoDom = $h5streamVideo.get(0)

    return new Promise(function(resolve, reject) {
      try {
        player = new WebRtcStreamer(h5streamVideoDom, webrtcUrl)
        player.connect(rtspUrl, audioUrl, webrtcOptions)

        needPausePlay = needPausePlay && !autoplay

        resolve(player)
      } catch (error) {
        reject(error)
      }
    })
  }

  function getRoomId(roomId) {
    roomId = Number.parseInt(roomId, 10) || Date.now()

    return roomId
  }

  function createPublisher() {
    getMediaListsApi()

    if (jitsiUrl) {
      jitsiPublisher = new XMPPVideoRoom(jitsiUrl, webrtcUrl, evnetBus)

      jitsiPublisher.query(toJoinRoomId, password)

      jitsiPublisher.join(toJoinRoomId, publishConfig, username, password)
    }

    if (janusUrl) {
      janusPublisher = new JanusVideoRoom(janusUrl, webrtcUrl, evnetBus)

      janusPublisher.join(getRoomId(toJoinRoomId), publishConfig, displayName)
    }
  }

  function destroyPublisher() {
    if (jitsiPublisher) {
      jitsiPublisher.leave(toJoinRoomId, username)

      jitsiPublisher.leaveAll()

      jitsiPublisher = null
    }

    if (janusPublisher) {
      janusPublisher.leave(getRoomId(toJoinRoomId), publishConfig, displayName)

      janusPublisher = null
    }
  }

  function togglePlay() {
    var paused = !h5streamVideoDom || h5streamVideoDom.paused

    isFromEvent = true

    if (paused) playH5Stream()
    else pauseH5Stream()

    return paused
  }

  function playH5Stream(isForce) {
    // console.log('playH5Stream============================', isForce)
    if (playH5streamPromise) return playH5streamPromise

    if (isForce) stopH5Stream()

    dealPlayIcon()

    isForce = isForce || !player

    var playerPromise = createPlayer(isForce)

    playH5streamPromise = playerPromise
      .then(function(playerInstance) {
        $h5streamVideo.prop('muted', 'muted')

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

    if (isPlayback) {
      if (isValidDatetime) updateTransitionDuration(0)
    }

    if (!player) return

    if (!needStop) return

    player.disconnect()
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

    if (h5streamVideoDom.paused || !hasH5streamPlayer) playH5Stream()

    deltaTime = Math.min(deltaTime, deltaDatetime)
    deltaTime = Math.floor(deltaTime)

    if (needPlay) {
      setTimeout(function(e) {
        if (!player) return

        seekApi(deltaTime)
        playH5Stream()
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
  // 获取 媒体 列表
  function getMediaListsApi() {
    return request({
      method: 'GET',
      url: webrtcUrl + '/api/getMediaList'
    })
  }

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
