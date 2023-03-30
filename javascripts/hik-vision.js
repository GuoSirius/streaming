$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var WebController = HikVision.WebController
  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var getWindowSize = DSW_CONSTANT.getWindowSize
  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = parse(location.search.slice(1))

  var ip = queryString.ip || '53.208.62.30'
  var port = +queryString.port || 443
  var appKey = queryString.appKey || '28243350'
  var secret = queryString.secret || 'kej161EVzVI0ut8eGlq0'
  var monitorNumber = queryString.monitorNumber || '34150216021315000016'

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay)
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)

  // device3--38 2022-08-25T16:41:28+08:00 2022-08-25T16:42:09+08:00
  startDatetime = dayjs(startDatetime) // 2022-08-25T16:41:54+08:00
  endDatetime = dayjs(endDatetime) // 2022-08-25T16:42:19+08:00

  var deltaDatetime = endDatetime.diff(startDatetime, 'second') || 0
  var totalDuration = formatDuration(deltaDatetime, 'second')

  var isValidDatetime = startDatetime.isValid() && endDatetime.isValid()
  var begintime = isValidDatetime ? startDatetime.format() : '' // 必须 ISO8601 格式
  var endtime = isValidDatetime ? endDatetime.format() : '' // 必须 ISO8601 格式

  var isPlayback = isValidDatetime
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var webControllerInstance = null

  var isPlaying = false
  var hasHiddenTab = false

  var $document = $(document)
  var $app = $('#app')
  var $h5streamVideo = $('#h5streamVideo')

  var appDom = $app.get(0)
  var h5streamVideoDom = $h5streamVideo.get(0)

  var config = lodash.merge({}, queryString, {
    szPluginContainer: 'h5streamVideoBox',
    ip: ip,
    port: port,
    appKey: appKey,
    secret: secret
  })

  initializeHikVisionPlayer()

  function initializeHikVisionPlayer() {
    if (platform.name === IE_NAME) {
      alert('请使用非 IE 内核浏览器进行播放，推荐使用 Chrome 内核浏览器！')

      return
    }

    createHikVisionPlayer()

    erdUltraFast.listenTo(appDom, function() {
      resizeCover()
    })

    $(window).on('beforeunload', function(e) {
      stop()
    })

    if (needCheckVisibilityChange) {
      $document.on('visibilitychange', function(e) {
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

  function createHikVisionPlayer() {
    var size = getWindowSize()

    var width = size.width
    var height = size.height

    webControllerInstance = new WebController(config, width, height)
    window.webControllerInstance = webControllerInstance

    setTimeout(() => {
      play()
    }, 1000)

    webControllerInstance.on(HikVision.HIK_VISION_WINDOW_SELECTED, console.log)
    webControllerInstance.on(HikVision.HIK_VISION_PREVIEW_PLACKBACK, console.log)
  }

  function play(needPlay) {
    if (!webControllerInstance) return

    isPlaying = true

    webControllerInstance.showWindow()

    webControllerInstance.play({
      cameraIndexCode: monitorNumber,
      startTimeStamp: startDatetime,
      endTimeStamp: endDatetime
    })
  }

  function pause(needStop) {
    if (!webControllerInstance) return

    webControllerInstance.hideWindow()
    webControllerInstance.stop()

    if (!needStop) return

    webControllerInstance.destroy()
  }

  function stop() {
    return pauseH5Stream(true)
  }

  function resizeCover() {
    if (!webControllerInstance) return

    var size = getWindowSize()

    var width = size.width
    var height = size.height

    webControllerInstance.resize(width, height)
  }

  function fullscreenHandler() {}
})
