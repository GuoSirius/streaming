$(function() {
  var parse = Qs.parse

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var queryString = WindowQueryString.getQueryString()

  var ip = queryString.ip || DSW_CONSTANT.h5streamIP
  var port = queryString.port || '8935'
  var host = queryString.host || ip + ':' + port
  var token = queryString.token || DSW_CONSTANT.h5streamToken
  var session = queryString.session || DSW_CONSTANT.h5streamSession

  var rootpath = queryString.rootpath || '/live'

  var useVideoJs = queryString.useVideoJs != null && !FALSITY_REGEXP.test(queryString.useVideoJs)
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = queryString.autoplay
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)

  if (TRUTH_REGEXP.test(autoplay)) autoplay = true
  else if (FALSITY_REGEXP.test(autoplay)) autoplay = false
  else autoplay = 'any'

  var url = 'rtmp://' + host + rootpath + '/' + token

  var $h5streamVideo = $('#h5streamVideo')
  var $h5streamVideoJs = $('#h5streamVideoJs')

  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoJsDom = $h5streamVideoJs.get(0)

  var player = null

  initializeH5streamPlayer()

  function initializeH5streamPlayer() {
    $h5streamVideo.hide()
    $h5streamVideoJs.hide()

    if (platform.name !== IE_NAME) {
      location.href = location.href.replace('/rtmp.html', '/h5stream.html')

      return
    }

    createPlayer()

    $(window).on('beforeunload', function(e) {
      stopPlay()
    })

    if (needCheckVisibilityChange) {
      $(document).on('visibilitychange', function(e) {
        if (document.visibilityState === 'hidden') pausePlay()
        else if (autoplay) startPlay()
      })
    }
  }

  function createPlayer() {
    if (useVideoJs) createVideoPlayer()
    else createFlowerPlayer()
  }

  function createVideoPlayer() {
    $h5streamVideoJs.show()

    player = videojs(h5streamVideoJsDom, { autoplay: autoplay }).ready(function() {
      player.src([{ src: url, type: 'rtmp/mp4' }])

      if (autoplay) player.play()
    })
  }

  function createFlowerPlayer() {
    $h5streamVideo.show()

    $h5streamVideo.attr('href', url)
    $h5streamVideo.data('rtmp', url)
    // $h5streamVideo.attr('data-rtmp', url)

    player = flowplayer('h5streamVideo', 'h5splayer/swf/flowplayer-3.2.18.swf', {
      clip: {
        live: true,
        provider: 'rtmp',
        autoPlay: !!autoplay,
        bufferLength: 0,
        bufferTime: 0
      },
      plugins: {
        rtmp: {
          url: 'h5splayer/swf/flowplayer.rtmp-3.2.13.swf',
          netConnectionUrl: url
        }
      }
    })
  }

  function startPlay() {
    if (!player) {
      createPlayer()

      if (!useVideoJs && autoplay) player.play()

      return
    }

    player.play()
  }

  function pausePlay() {
    if (!player) return false

    player.pause()

    return true
  }

  function stopPlay() {
    if (!player) return false

    player.stop()

    if (lodash.isFunction(window.gc)) window.gc()

    return true
  }

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.play = startPlay
  DSW_HANDSHAKE_MODEL.pause = pausePlay
  DSW_HANDSHAKE_MODEL.stop = stopPlay
  // postmate-iframe end
})
