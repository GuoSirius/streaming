$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NAMESPACE = DSW_CONSTANT.NAMESPACE
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var NUMBER_REGEXP = DSW_CONSTANT.NUMBER_REGEXP
  var INTEGER_REGEXP = DSW_CONSTANT.INTEGER_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var DEFAULT_VIEWERJS_OPTIONS = DSW_CONSTANT.DEFAULT_VIEWERJS_OPTIONS

  var getFilePath = DSW_CONSTANT.getFilePath
  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = WindowQueryString.getQueryString()

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var handshake = null
  var appInstance = null
  var deviceInstance = null
  var viewerJsInstance = null

  var lineText = '我是清晰文本'

  var $document = $(document)
  var $app = $('#app')

  var appDom = $app.get(0)

  initialize()

  function initialize() {
    initializeApplication()

    screenfull.on('change', function(e) {
      if (appInstance) appInstance.isFullscreen = !!screenfull.isFullscreen

      if (screenfull.isFullscreen) {
        $deviceControlFullscreen.attr('title', '退出全屏')

        $deviceControlFullscreenIcon.removeClass('fa-arrows-alt').addClass('fa-minimize')
      } else {
        $deviceControlFullscreen.attr('title', '开启全屏')

        $deviceControlFullscreenIcon.removeClass('fa-minimize').addClass('fa-arrows-alt')
      }
    })

    if (fullscreen) fullScreen()

    WindowQueryString.registerBeforeUnload(function(e) {
      // TODO
    }, false)
  }

  // 初始化 应用
  function initializeApplication() {
    appInstance = new Vue({
      el: '#app',
      data: function() {

        return {
          random: Date.now(),
          isFullscreen: false
        }
      },
      computed: {
        fullscreenText: function() {
          var isFullscreen = this.isFullscreen

          return isFullscreen ? '退出全屏' : '开启全屏'
        }
      },
      mounted: function() {
        drawText(this)

        initializeViewerJs(void 0, this)
      },
      methods: {
        fullscreenHandler: function() {
          fullScreen()
        }
      }
    })

    if (isDebugging) window.appInstance = appInstance
  }

  // 全屏
  function fullScreen() {
    var _appDom = appDom

    if (appInstance && appInstance.$el) _appDom = appInstance.$el

    _appDom = document.documentElement || document.body || _appDom

    if (!screenfull.isEnabled || !_appDom) return

    if (screenfull.isFullscreen) screenfull.exit()
    else screenfull.request(_appDom)
  }

  function initializeViewerJs(isForce, app) {
    app = appInstance || app
    isForce = isForce === true

    if (viewerJsInstance instanceof Viewer && !isForce) return viewerJsInstance

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.destroy()

    viewerJsInstance = null

    if (!app) return viewerJsInstance

    var $refs = app.$refs

    if (!$refs) return viewerJsInstance

    var element = $refs.devicePreviewLists

    if (!element) return viewerJsInstance

    viewerJsInstance = new Viewer(element, DEFAULT_VIEWERJS_OPTIONS)

    return viewerJsInstance
  }

  function updateViewerJs() {
    initializeViewerJs()

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.update()
  }

  function drawText(app) {
    app = app == null ? appInstance : app

    if (!app) return

    var $refs = app.$refs

    var text = $refs.text
    var canvas = $refs.canvas
    var canvasDpr = $refs.canvasDpr
    var canvasDprScale = $refs.canvasDprScale
    var canvasDprFontSize = $refs.canvasDprFontSize
    var canvasDprScaleFontSize = $refs.canvasDprScaleFontSize

    var dpr = +window.devicePixelRatio || 1

    drawCanvas(canvas, false)
    drawCanvas(canvasDpr, true, false)
    drawCanvas(canvasDprScale)
    drawCanvas(canvasDprFontSize, true, false, true)
    drawCanvas(canvasDprScaleFontSize, true, true, true)

    CanvasFamily.textToCanvas(lineText + '\n123', {
      // needBlobCanvas: true,
      // useScale: false,
      fontSize: 24,
      textColor: 'red',
      // textAlign: 'right',
      textAlign: 'center',
      // fontWeight: 'bold',
      fontFamily: 'sans-serif'
    }, dpr || 10).then(function(result) {
      console.log(result)

      var canvas = result.canvas
      var base64Image = result.base64Image

      var image = document.createElement('img')

      image.src = base64Image
      canvas.className = 'ignored'

      text.after(image)
      text.after(canvas)
    })
  }

  function drawCanvas(canvas, needDPR, needScale, needScaleFontSize) {
    needDPR = needDPR !== false
    needScale = needScale == null ? needDPR : !!needScale
    needScaleFontSize = needScaleFontSize === true

    var dpr = +window.devicePixelRatio || 1
    var fontSize = 24
    var fontWeight = 'bold' // normal

    if (!needDPR) dpr = 1

    if (needScaleFontSize) fontSize *= dpr

    var context = canvas.getContext('2d')

    var width = 240
    var height = 180

    canvas.width = width * dpr
    canvas.height = height * dpr

    context.save()

    if (needScale) context.scale(dpr, dpr)

    context.font = 'normal normal normal normal ' + fontSize + 'px serif,sans-serif'
    context.fillStyle = 'red'
    context.textBaseline  = 'top'

    console.log(context.measureText(lineText).width)

    context.fillText(lineText, width - 72, height - 24)
    context.fillText(lineText, 0, 0)
    // context.strokeText(lineText, 0, 0)

    context.restore()
  }

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  // postmate-iframe end
})
