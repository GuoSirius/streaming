$(function() {
  var parse = Qs.parse

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var queryString = parse(location.search.slice(1))

  var ip = queryString.ip || DSW_CONSTANT.h5streamIP
  var port = queryString.port || '8935'
  var host = queryString.host || ip + ':' + port
  var token = queryString.token || DSW_CONSTANT.h5streamToken
  var session = queryString.session || DSW_CONSTANT.h5streamSession

  var rootpath = queryString.rootpath || '/live'

  var useVideoJs = queryString.useVideoJs != null && !FALSITY_REGEXP.test(queryString.useVideoJs)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay)
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var url = 'rtmp://' + host + rootpath + '/' + token

  var $h5streamVideo = $('#h5streamVideo')
  var $h5streamVideoJs = $('#h5streamVideoJs')

  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoJsDom = $h5streamVideoJs.get(0)

  initializeH5streamPlayer()

  function initializeH5streamPlayer() {
    $h5streamVideo.hide()
    $h5streamVideoJs.hide()

    if (useVideoJs) createVideoPlayer()
    else createFlowerPlayer()
  }

  function createVideoPlayer() {
    $h5streamVideoJs.show()

    var player = videojs(h5streamVideoJsDom, { autoplay: 'any' }).ready(function() {
      this.src([{ src: url, type: 'rtmp/mp4' }])

      player.play()
    })
  }

  function createFlowerPlayer() {
    $h5streamVideo.show()

    $h5streamVideo.attr('href', url)
    $h5streamVideo.data('rtmp', url)
    // $h5streamVideo.attr('data-rtmp', url)

    flowplayer('h5streamVideo', 'h5splayer/swf/flowplayer-3.2.18.swf', {
      clip: {
        live: true,
        provider: 'rtmp',
        autoPlay: autoplay,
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
})
