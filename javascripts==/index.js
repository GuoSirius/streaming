$(function() {
  var parse = VideoFlvJS.parse
  var lodash = VideoFlvJS.lodash

  var flvjs = VideoFlvJS.flvjs
  var videojs = VideoFlvJS.videojs

  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var mediaDataSource = VideoFlvJS.DEFAULT_MEDIA_DATA_SOURCE
  var config = VideoFlvJS.DEFAULT_CONFIG
  var DEFAULT_OPTIONS = VideoFlvJS.DEFAULT_OPTIONS

  var queryString = WindowQueryString.getQueryString()

  var src = queryString.playSrc || queryString.src
  var type = queryString.mimeType || queryString.type

  if (/^webrtc:\/\//i.test(src)) type = 'video/rtc-flv'
  else if (/^rtmp:\/\//i.test(src) || /\.flv(?:$|#|\?)/i.test(src)) type = 'video/flv'
  else if (!type) type = 'video/mp4'

  var hasAudio = !FALSITY_REGEXP.test(queryString.hasAudio)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = queryString.autoplay
  var controls = !FALSITY_REGEXP.test(queryString.controls)

  if (TRUTH_REGEXP.test(autoplay)) autoplay = true
  else if (FALSITY_REGEXP.test(autoplay)) autoplay = false
  else autoplay = 'any'

  muted = muted || !!autoplay

  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var player = null
  var source = { type: type, src: src }

  var isPlaying = false
  var hasHiddenTab = false

  var options = lodash.merge({}, DEFAULT_OPTIONS, {
    fluid: true,
    muted: muted,
    controls: controls,
    autoplay: autoplay,
    // aspectRatio: '16:9', // 4:3 16:9
    flvjs: {
      mediaDataSource: lodash.merge({}, mediaDataSource, { hasAudio: hasAudio }),
      config: config
    },
    html5: {},
    sources: [
      // source,
      // { src: 'medias/oceans.mp4' },
      // { type: 'video/rtc-flv', src: 'webrtc://10.74.4.9/live/5' },
      // { type: 'video/flv', src: 'http://10.74.4.9:8080/live/5.flv' },
      { type: 'video/flv', src: 'https://mister-ben.github.io/videojs-flvjs/bbb.flv' },
      // { src: 'https://d2zihajmogu5jn.cloudfront.net/bipbop-advanced/bipbop_16x9_variant.m3u8' },
      // { type: 'hls', src: 'https://d2zihajmogu5jn.cloudfront.net/bipbop-advanced/bipbop_16x9_variant.m3u8' }
    ]
  })

  player = videojs('video', options, function onPlayerReady() {
    videojs.log('Your player is ready!')

    // In this context, `this` is the player that was created by Video.js.
    // this.play()

    player.on('play', function() {
      isPlaying = true

      startFaceTrack(getVideo())
    })

    player.on('pause', function() {
      isPlaying = hasHiddenTab

      stopFaceTrack()
    })

    player.on('error', function() {
      isPlaying = false

      stopFaceTrack()
    })

    // How about an event listener?
    player.on('ended', function() {
      videojs.log('Awww...over so soon?!')

      isPlaying = false

      stopFaceTrack()
    })
  })

  setTimeout(function() {
    videojs.log(source)

    if (!src) return

    player.src(source)

    if (autoplay) player.play()
  }, 0)

  window.player = player

  if (needCheckVisibilityChange) {
    $(document).on('visibilitychange', function(e) {
      if (document.visibilityState === 'hidden') {
        hasHiddenTab = true

        player.pause()
      } else {
        hasHiddenTab = false

        if (isPlaying) player.play()
      }
    })
  }

  function getVideo() {
    if (!player) return null

    var $faceVideo = $(player.el()).children('video').eq(0)

    return $faceVideo
  }

  function play() {
    if (!player) return

    player.play()
  }

  function pause(needStop) {
    if (!player) return

    player.pause()
  }

  function stop() {
    return pause(true)
  }

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.play = play
  DSW_HANDSHAKE_MODEL.pause = pause
  DSW_HANDSHAKE_MODEL.stop = stop
  // postmate-iframe end
})
