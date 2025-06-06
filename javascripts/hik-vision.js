$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var WebController = HikVision.WebController
  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var getWindowSize = DSW_CONSTANT.getWindowSize
  var formatDuration = DSW_CONSTANT.formatDuration

  var UPDATE_POSITION_EVENT = DSW_HANDSHAKE_MODEL.UPDATE_POSITION_EVENT

  var queryString = WindowQueryString.getQueryString()

  var ip = queryString.ip || '53.208.62.30'
  var port = +queryString.port || 443
  var appKey = queryString.appKey || '28243350'
  var secret = queryString.secret || 'kej161EVzVI0ut8eGlq0'
  var monitorNumber = queryString.monitorNumber || '34150216021315000016'

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var usePackage = queryString.usePackage != null && !FALSITY_REGEXP.test(queryString.usePackage)
  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay)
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

  var setDocTitle = void 0
  var webControlInstance = null
  var webControllerInstance = null
  var initializePluginPromise = null

  var retryCount = 0
  var playMode = isPlayback ? 1 : 0
  var buttonIDs = '0,1,16,256,257,258,259,260,512,513,514,515,516,517,768,769'

  var isPlaying = false
  var hasHiddenTab = false

  var $document = $(document)
  var $app = $('#app')
  var $h5streamVideo = $('#h5streamVideo')
  var $h5streamVideoBox = $('#h5streamVideoBox')

  var appDom = $app.get(0)
  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoBoxDom = $h5streamVideoBox.get(0)

  var config = lodash.merge({}, {
    szPluginContainer: 'h5streamVideoBox',
    ip: ip,
    port: port,
    appKey: appKey,
    secret: secret,
    playMode: playMode
  })

  initializeHikVisionPlayer()

  function initializeHikVisionPlayer() {
    if (platform.name === IE_NAME) {
      alert('请使用非 IE 内核浏览器进行播放，推荐使用 Chrome 内核浏览器！')

      return
    }

    try {
      if (window.top !== window) {
        setDocTitle = function(uuid) {
          console.log('setDocTitle', uuid)

          if (webControlInstance) webControlInstance._pendBg = false
        }
      }
    } catch(error) {
      setDocTitle = void 0
    }

    if (usePackage) createHikVisionPlayer()
    else createWebControl()

    erdUltraFast.listenTo(appDom, function() {
      resizeCover()
    })

    $(window)
      .on('beforeunload', function(e) {
        stop()
      })
      .on('scroll', function(e) {
        resizeCover()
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

    webControllerInstance.initialize().then(function() {
      if (autoplay) play()
    })

    webControllerInstance.on(HikVision.HIK_VISION_WINDOW_SELECTED, console.log)
    webControllerInstance.on(HikVision.HIK_VISION_PREVIEW_PLACKBACK, console.log)
  }

  function createWebControl() {
    var options = lodash.merge({}, {
      szPluginContainer: 'h5streamVideoBox',
      iServicePortStart: 15900,
      iServicePortEnd: 15909,
      szClassId: '23BF3B0A-2C56-4D97-9C03-0CB103AA8F11',
      cbConnectSuccess: function() {
        // 实例创建成功后需要启动服务
        webControlInstance
          .JS_StartService('window', { dllPath: './VideoPluginConnect.dll' })
          .then(function() {
            var size = getWindowSize()

            var width = size.width
            var height = size.height

            setWindowControlCallback()

            return webControlInstance.JS_CreateWnd('h5streamVideoBox', width, height, { cbSetDocTitle: setDocTitle })
          })
          .then(function () {
            handshakeModel.then(function(parent) {
              if (!parent || !lodash.isFunction(parent.emit)) return

              parent.emit(UPDATE_POSITION_EVENT, 'webControlInstance.JS_CreateWnd is OK')
            })

            return initializePlugin()
          })
      },
      cbConnectError: function() {
          webControlInstance = null

          $h5streamVideoBox.html('插件未启动，正在尝试启动，请稍候...')

          WebControl.JS_WakeUp('VideoWebPlugin://')

          retryCount ++

          if (retryCount >= 3) {
            retryCount = 0

            $h5streamVideoBox.html('插件启动失败，请检查插件是否安装！')

            return alert('插件启动失败，请检查插件是否安装！')
          }

          setTimeout(function(e) {
            createWebControl()
          }, 3000)
      },
      cbConnectClose: function(isNormalClose) {
        webControlInstance = null
      }
    })

    webControlInstance = new WebControl(options)
    window.webControlInstance = webControlInstance
  }

  function play(needPlay) {
    isPlaying = true

    if (webControlInstance) {
      showWindow()
      startPlay()

      return
    }

    if (!webControllerInstance)

    webControllerInstance.showWindow()

    webControllerInstance.play({
      cameraIndexCode: monitorNumber,
      startTimeStamp: startDatetime,
      endTimeStamp: endDatetime
    })
  }

  function pause(needStop) {
    if (webControlInstance) {
      hideWindow()
      stopAllPlay()
    } else if (webControllerInstance) {
      webControllerInstance.hideWindow()
      webControllerInstance.stop()
    }

    if (!needStop) return

    initializePluginPromise = null

    if (webControlInstance) destroy()
    else if (webControllerInstance) webControllerInstance.destroy()

    if (lodash.isFunction(window.gc)) window.gc()
  }

  function stop() {
    return pause(true)
  }

  function encrypt(publicRSAKey, appSecret) {
    var jsEncrypt = new JSEncrypt()
    jsEncrypt.setPublicKey(publicRSAKey)

    appSecret = appSecret || secret

    return jsEncrypt.encrypt(appSecret)
  }

  function formatResult(result) {
    if (!lodash.isPlainObject(result)) result = {}

    var responseResult = result.responseMsg || {}
    var message = responseResult.msg

    if (lodash.isPlainObject(message)) {
      responseResult.data = lodash.merge({}, responseResult.data, message)
    }

    responseResult.message = message
    responseResult.originalResult = result

    return responseResult
  }

  function requestInterface(funcName, params, needInitialize) {
    needInitialize = needInitialize !== false

    if (lodash.isBoolean(params)) {
      needInitialize = params
      params = {}
    }

    var argument = void 0
    var requestPromise = Promise.resolve()

    if (lodash.isPlainObject(params)) argument = JSON.stringify(params)

    if (!funcName || !lodash.isString(funcName) || !webControlInstance) {
      return Promise.reject(new Error('funcName 未设置 或者 尚未初始化 WebControl 控件！'))
    }

    if (needInitialize) requestPromise = initializePlugin()

    return requestPromise.then(function() {
      return webControlInstance
        .JS_RequestInterface({ funcName: funcName, argument: argument })
        .then(function(result) {
          return formatResult(result)
        })
    })
  }

  function getRSAPublicKey(needEncrypt) {
    return requestInterface('getRSAPubKey', { keyLength: 2048 }, false).then(function(result) {
      var publicRSAKey = result.data
      publicRSAKey = publicRSAKey ? publicRSAKey.rsaPubKey : publicRSAKey
      publicRSAKey = publicRSAKey || result.data

      if (needEncrypt) return encrypt(publicRSAKey)

      return publicRSAKey
    })
  }

  function initializePlugin() {
    if (initializePluginPromise) return initializePluginPromise

    initializePluginPromise = getRSAPublicKey()
      .then(function(publicRSAKey) {
        var secret = encrypt(publicRSAKey)

        return requestInterface(
          'init',
          {
            ip: ip,                                    // API网关IP地址，综合安防管理平台IP地址，必填
            port: port,                                // 端口，综合安防管理平台端口，若启用HTTPS协议，默认 443
            appkey: appKey,                            // API网关提供的appkey，综合安防管理平台提供的appkey，必填
            secret: secret,                            // API网关提供的secret，综合安防管理平台提供的secret，必填
            playMode: playMode,                        // 播放模式（决定显示预览还是回放界面）0-预览，1-回放
            layout: '1x1',                             // 布局
            enableHTTPS: 1,                            // 是否启用HTTPS协议与综合安防管理平台交互，这里总是填1
            encryptedFields: 'secret',                 // 加密字段，默认加密领域为 secret
            showToolbar: 1,                            // 是否显示工具栏，0-不显示，非0-显示
            showSmart: 1,                              // 是否显示智能信息（如配置移动侦测后画面上的线框），0-不显示，非0-显示
            buttonIDs: buttonIDs,                      // 自定义工具条按钮
            reconnectTimes: 0,                         // 0-无限重连 >0-重连次数 <0-不重连，不填默认无限重连
            reconnectDuration: 5                       // 取值 1~10 秒， 如超出最小或最大值，以最小或最大值为准
          },
          false
        ).then(function() {
          // 初始化后 resize 一次，规避 firefox 下首次显示窗口后插件窗口未与DIV窗口重合问题
          resizeCover()

          if (autoplay) play()
        })
      })
      .catch(function() {
        initializePluginPromise = null
      })

    return initializePluginPromise
  }

  function setWindowControlCallback() {
    if (!webControlInstance) return

    webControlInstance.JS_SetWindowControlCallback({
      cbIntegrationCallBack: integrationCallBack
    })
  }

  function setDocOffset(top, left) {
    if (!webControlInstance) return

    webControlInstance.JS_SetDocOffset({ top: top, left: left })
  }

  function integrationCallBack(data) {
    if (!consolelog) return

    var result = formatResult(data)

    console.log(result, data)
  }

  function resizeCover(needSetWindowCover) {
    var size = getWindowSize()

    var width = size.width
    var height = size.height

    if (webControlInstance) {
      webControlInstance.JS_Resize(width, height)
    } else if (webControllerInstance) {
      webControllerInstance.resize(width, height)
    }

    if (needSetWindowCover !== false) setWindowCover()
  }

  function setWindowCover(data) {
    var size = getWindowSize()

    var width = size.width
    var height = size.height

    var pluginWidth = $h5streamVideoBox.width()
    var pluginHeight = $h5streamVideoBox.height()

    var boundingClientRect = h5streamVideoBoxDom.getBoundingClientRect()
    var top = boundingClientRect.top
    var left = boundingClientRect.left
    var right = boundingClientRect.right
    var bottom = boundingClientRect.bottom

    var coverTop = top < 0 ? Math.abs(top) : 0
    var coverLeft = left < 0 ? Math.abs(left) : 0
    var coverRight = right > width ? Math.round(right - width) : 0
    var coverBottom = bottom > height ? Math.round(bottom - height) : 0

    coverTop = coverTop > height ? height : coverTop
    coverLeft = coverLeft > width ? width : coverLeft
    coverRight = coverRight > width ? width : coverRight
    coverBottom = coverBottom > height ? height : coverBottom

    if (data) {
      var windowSize = data.windowSize
      var iframePosition = data.iframePosition

      if (windowSize && iframePosition) {
        var windowWidth = windowSize.width
        var windowHeight = windowSize.height

        var pluginTop = iframePosition.top
        var pluginLeft = iframePosition.left
        var pluginRight = iframePosition.right
        var pluginBottom = iframePosition.bottom

        // 判断剪切矩形的 上边距
        if (pluginTop < 0 && Math.abs(pluginTop) > top) coverTop = Math.abs(pluginTop) - top
        else coverTop = 0

        // 判断剪切矩形的 左边距
        if (pluginLeft < 0 && Math.abs(pluginLeft) > left) coverLeft = ath.abs(pluginLeft) - left
        else coverLeft = 0

        // 判断剪切矩形的 右边距
        var W1 = width - right
        var W2 = windowWidth - pluginLeft

        if (W2 < pluginWidth) coverRight = Math.max(0, width - W2 - W1) || 0
        else coverRight = 0

        // 判断剪切矩形的 下边距
        var H1 = pluginBottom - windowHeight
        var H2 = height - bottom

        coverBottom = Math.max(0, H1 - H2) || 0
      }
    }

    // 多1个像素点防止还原后边界缺失一个像素条
    if (webControlInstance) webControlInstance.JS_RepairPartWindow(0, 0, width + 1, height + 1)
    else if (webControllerInstance) webControllerInstance.repairPartWindow(0, 0, width + 1, height + 1)

    if (coverTop != 0) {
      // 多剪掉一个像素条，防止出现剪掉一部分窗口后出现一个像素条
      if (webControlInstance) webControlInstance.JS_CuttingPartWindow(0, 0, width + 1, coverTop + 1)
      else if (webControllerInstance) webControllerInstance.cutPartWindow(0, 0, width + 1, coverTop + 1)
    }

    if (coverLeft != 0) {
      if (webControlInstance) webControlInstance.JS_CuttingPartWindow(0, 0, coverLeft + 1, height + 1)
      else if (webControllerInstance) webControllerInstance.cutPartWindow(0, 0, coverLeft + 1, height + 1)
    }

    if (coverRight != 0) {
      if (webControlInstance) webControlInstance.JS_CuttingPartWindow(width - coverRight, 0, coverRight + 1, height + 1)
      else if (webControllerInstance) webControllerInstance.cutPartWindow(width - coverRight, 0, coverRight + 1, height + 1)
    }

    if (coverBottom != 0) {
      if (webControlInstance) webControlInstance.JS_CuttingPartWindow(0, height - coverBottom, width + 1, coverBottom + 1)
      else if (webControllerInstance) webControllerInstance.cutPartWindow(0, height - coverBottom, width + 1, coverBottom + 1)
    }
  }

  function startPlay() {
    if (isPlayback) {
      var startTimeStamp = startDatetime.unix().toString()
      var endTimeStamp = endDatetime.unix().toString()

      return requestInterface('startPlayback', {
        wndId: -1,                                      // -1 或未指定-空闲窗口预览
        cameraIndexCode: monitorNumber,                 // 监控点编号
        streamMode: 0,                                  // 0-主码流 1-子码流
        transMode: 1,                                   // 0-UDP 1-TCP，如未指定则使用默认值 1
        gpuMode: 0,                                     // 0-不启用 1-启用，如未指定则使用默认值 0
        startTimeStamp: startTimeStamp,                 // 单位：秒，开始播放时间，开始时间必须小于结束时间
        endTimeStamp: endTimeStamp,                     // 单位：秒，播放结束时间，开始时间必须小于结束时间
        // playTimeStamp: playTimeStamp,                // 单位：秒，播放时间戳，如果大于或等于 endTimeStamp，则失败
        recordLocation: 1                               // 0-中心存储 1-设备存储，如未指定则使用默认值 0
      })
    }

    return requestInterface('startPreview', {
      wndId: -1,                                      // -1 或未指定-空闲窗口预览
      cameraIndexCode: monitorNumber,                 // 监控点编号
      streamMode: 0,                                  // 0-主码流 1-子码流
      transMode: 1,                                   // 0-UDP 1-TCP，如未指定则使用默认值 1
      gpuMode: 0                                      // 0-不启用 1-启用，如未指定则使用默认值 0
    })
  }

  function stopAllPlay() {
    if (isPlayback) return requestInterface('stopAllPlayback')

    return requestInterface('stopAllPreview')
  }

  function showWindow() {
    if (!webControlInstance) return

    webControlInstance.JS_ShowWnd()
  }

  function hideWindow() {
    if (!webControlInstance) return

    webControlInstance.JS_HideWnd()
  }

  function destroy() {
    if (!webControlInstance) return

    // 先让窗口隐藏，规避可能的插件窗口滞后于浏览器消失问题
    hideWindow()

    webControlInstance.JS_Disconnect()
  }

  function fullscreenHandler() {}

  // postmate-iframe start
  function parentResizeHandler(data) {
    parentScrollHandler(data)
  }

  function parentScrollHandler(data) {
    data = data || {}

    var iframeOffset = data.iframeOffset || {}

    var negativeIdTop = iframeOffset.negativeIdoTop
    var negativeIdLeft = iframeOffset.negativeIdoLeft

    setDocOffset(negativeIdTop, negativeIdLeft)

    resizeCover(false)
    setWindowCover(data)
  }

  function parentPositionHandler(data) {
    return parentScrollHandler(data)
  }

  DSW_HANDSHAKE_MODEL.play = play
  DSW_HANDSHAKE_MODEL.pause = pause
  DSW_HANDSHAKE_MODEL.stop = stop

  DSW_HANDSHAKE_MODEL.parentResizeHandler = parentResizeHandler
  DSW_HANDSHAKE_MODEL.parentScrollHandler = parentScrollHandler
  DSW_HANDSHAKE_MODEL.parentPositionHandler = parentPositionHandler
  // postmate-iframe end
})
