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
  var alt = queryString.alt || '无信号'
  var title = queryString.title
  var poster = queryString.poster

  var isLive = !FALSITY_REGEXP.test(queryString.live)
  var needSpeed = !FALSITY_REGEXP.test(queryString.speed)
  var needLoop = queryString.loop != null && !FALSITY_REGEXP.test(queryString.loop)

  var aspect = queryString.aspect || '16:9'
  var isAspect = !FALSITY_REGEXP.test(queryString.isAspect)
  var isFluent = !FALSITY_REGEXP.test(queryString.fluent)
  var needStretch = queryString.stretch != null && !FALSITY_REGEXP.test(queryString.stretch)
  var showCustomButton = !FALSITY_REGEXP.test(queryString.showCustomButton)
  var isResolution = !FALSITY_REGEXP.test(queryString.isResolution)
  var defaultResolution = queryString.defaultResolution || 'hd'
  var timeout = +queryString.timeout || 0
  var hasAudio = !FALSITY_REGEXP.test(queryString.hasAudio)
  var hasVideo = !FALSITY_REGEXP.test(queryString.hasVideo)
  var isTransCoding = queryString.isTransCoding != null && !FALSITY_REGEXP.test(queryString.isTransCoding)

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay)
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)

  // device3--38 2022-08-25 16:41:28 2022-08-25 16:42:09
  startDatetime = dayjs(startDatetime) // 2022-08-25 16:41:54
  endDatetime = dayjs(endDatetime) // 2022-08-25 16:42:19

  var deltaDatetime = endDatetime.diff(startDatetime, 'second') || 0
  var totalDuration = formatDuration(deltaDatetime, 'second')

  var isValidDatetime = startDatetime.isValid() && endDatetime.isValid()
  var startTime = isValidDatetime ? startDatetime.format() : ''
  var endTime = isValidDatetime ? endDatetime.format() : ''

  var isPlayback = isValidDatetime
  var isLiving = !isPlayback && !!isLive
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var $app = $('#app')
  var $easyPlayer = $('#easyPlayer')

  var easyPlayerDom = $easyPlayer.get(0)

  var easyPlayer = null
  var $easyPlayerVideo = null
  var easyPlayerVideoDom = null

  var isPlaying = false
  var hasHiddenTab = false

  var config = {
    debug: consolelog,
    videoUrl: src,
    videoTitle: title,
    snapUrl: poster,
    muted: muted || autoplay,
    autoPlay: autoplay,
    speed: needSpeed,
    loop: needLoop,
    alt: alt,
    aspect: aspect,
    isaspect: isAspect,
    fluent: isFluent,
    timeout: timeout,
    stretch: needStretch,
    showCustomButton: showCustomButton,
    isresolution: isResolution,
    resolutiondefault: defaultResolution,
    isTransCoding: isTransCoding,
    decodeType: 'auto'
  }

  initializeEasyPlayer()

  function initializeEasyPlayer() {
    if (!easyPlayerDom) return

    lodash.forEach(config, function(val, key) {
      if (val == null) return

      var attrKey = lodash.kebabCase(key)

      easyPlayerDom.setAttribute(attrKey, val)
    })

    easyPlayer = easyPlayerDom.getVueInstance()
    window.easyPlayer = easyPlayer

    $easyPlayer.on('play', function() {
      isPlaying = true
      $easyPlayerVideo = $app.find('video')
      easyPlayerVideoDom = $easyPlayerVideo.get(0)

      if (!muted) {
        $easyPlayerVideo.prop('muted', false)
        $easyPlayerVideo.removeProp('muted')
      }

      startFaceTrack($easyPlayerVideo)
    })

    $easyPlayer.on('pause', function() {
      isPlaying = hasHiddenTab
      stopFaceTrack()
    })

    $easyPlayer.on('ended', function() {
      isPlaying = false
      stopFaceTrack()
    })

    $easyPlayer.on('error', function(error) {
      isPlaying = false
      stopFaceTrack()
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

  function play() {
    if (!easyPlayer) return

    $easyPlayerVideo.prop('muted', 'muted')

    easyPlayer.play()
  }

  function pause(needStop) {
    if (!easyPlayerVideoDom) return

    if (needStop) {
      easyPlayerVideoDom.stop()

      if (lodash.isFunction(window.gc)) window.gc()
    } else easyPlayerVideoDom.pause()
  }

  function stop() {
    return pause(true)
  }

  // postmate-iframe start
  function snapshot(needBlob, needRealSize) {
    return GetAvailableMedia.snapshot($easyPlayerVideo, needBlob, needRealSize)
  }

  DSW_HANDSHAKE_MODEL.play = play
  DSW_HANDSHAKE_MODEL.pause = pause
  DSW_HANDSHAKE_MODEL.stop = stop
  DSW_HANDSHAKE_MODEL.snapshot = snapshot
  // postmate-iframe end
})
