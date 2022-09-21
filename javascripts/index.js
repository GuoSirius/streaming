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

  var queryString = parse(location.search.slice(1))

  var src = queryString.src
  var type = queryString.type || 'video/flv'
  var autoplay = queryString.autoplay
  var controls = queryString.controls
  var hasAudio = queryString.hasAudio

  if (TRUTH_REGEXP.test(autoplay)) autoplay = true
  else if (autoplay == null || FALSITY_REGEXP.test(autoplay)) autoplay = false
  else autoplay = 'any'

  controls = !FALSITY_REGEXP.test(controls)
  hasAudio = !FALSITY_REGEXP.test(hasAudio)

  var source = { type: type, src: src }

  var options = lodash.merge({}, DEFAULT_OPTIONS, {
    fluid: true,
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

  var player = videojs('video', options, function onPlayerReady() {
    videojs.log('Your player is ready!')

    // In this context, `this` is the player that was created by Video.js.
    // this.play()

    this.on('play', function() {
      startFaceTrack(getVideo())
    })

    this.on('pause', function() {
      stopFaceTrack()
    })

    this.on('error', function() {
      stopFaceTrack()
    })

    // How about an event listener?
    this.on('ended', function() {
      videojs.log('Awww...over so soon?!')

      stopFaceTrack()
    })
  })

  setTimeout(function() {
    videojs.log(source)

    if (!src) return

    player.src(source)
    // player.play()
  }, 0)

  window.player = player

  function getVideo() {
    if (!player) return null

    var $faceVideo = $(player.el()).children('video').eq(0)

    return $faceVideo
  }
})
