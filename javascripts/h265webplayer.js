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

  var getFilePath = DSW_CONSTANT.getFilePath
  var getWindowSize = DSW_CONSTANT.getWindowSize
  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = WindowQueryString.getQueryString()

  var src = queryString.playSrc || queryString.src || 'https://omc3i.codesandbox.io/ts/playlist.m3u8'
  var type = queryString.mimeType || queryString.type
  var token = queryString.token

  var isLive = !FALSITY_REGEXP.test(queryString.isLive)
  var moovStartFlag = !FALSITY_REGEXP.test(queryString.moovStartFlag)
  var needRenderScreenYUV = queryString.needRenderScreenYUV != null && !FALSITY_REGEXP.test(queryString.needRenderScreenYUV)

  if (src === 'mp4') src = getFilePath('medias/h265.mp4')

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var hasAudio = !FALSITY_REGEXP.test(queryString.hasAudio)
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

  var isPlayback = isValidDatetime || !isLive
  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var player = null
  var Events = h265js.Events
  var PLAYER_CORE_TYPE_DEFAULT = 0
  var PLAYER_CORE_TYPE_CNATIVE = 1

  var isPlaying = false
  var isFromEvent = false
  var isMouseDown = false
  var hasHiddenTab = false
  var isAbruptChange = false
  var previousDeltaTime = -1

  var $document = $(document)
  var $app = $('#app')
  var $h5streamCanvas = $('#h5streamCanvas')
  var $h5streamAudio = $('#h5streamAudio')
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
  var $gsH5streamPtzControl = $('#gsH5streamPtzControl')

  var $gsH5streamControlFullscreen = $('#gsH5streamControlFullscreen')
  var $gsH5streamControlFullscreenIcon = $('#gsH5streamControlFullscreenIcon')

  var $gsH5streamControlRefresh = $('#gsH5streamControlRefresh')
  var $gsH5streamControlClose = $('#gsH5streamControlClose')
  // 流媒体控制 end

  var appDom = $app.get(0)
  var h5streamCanvasDom = $h5streamCanvas.get(0)
  var h5streamAudioDom = $h5streamAudio.get(0)
  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoBoxDom = $h5streamVideoBox.get(0)

  initializePlayer()

  function initializePlayer() {
    createPlayer()

    erdUltraFast.listenTo(appDom, function() {
      resizePlayer()
    })
  }

  function createPlayer() {
    fixMimeType()

    createHEVCPlayer()
    // createGoldVideoPlayer()
    // createKingsoftCloudPlayer()
  }

  /**
   * 1、MP4格式的点播视频（音频需是 AAC 格式的，其余音频格式待兼容）
   * 2、FLV http-flv协议的直播视频
   */
  function createKingsoftCloudPlayer() {
    $h5streamCanvas.show()
    $h5streamAudio.hide()
    $h5streamVideo.hide()
    $h5streamVideoBox.hide()

    if (isPlayback) $gsH5streamPlayAction.show()
    else $gsH5streamPlayAction.hide()

    type = lodash.toUpper(type) || void 0

    player = h265js.createPlayer(
      {
        type: type,
        isLive: !isPlayback
      },
      {
        url: src,
        token: token, // f8ce4d1adb97c46f28161a368529b557
        enableYUVrender: true,
        enableSkipFrame: false,
        isShowStatistics: false,
        disableStreamLoader: false,
        seekType: 'range',
        wasmFilePath: 'libqydecoder.wasm',
        bufferTime: 500, // 启播前缓冲视频时长（ms）
        timeToDecideWaiting: 1000, // 暂停多久算卡顿, 默认 500ms
        lazyLoadMaxDuration: 3 * 60,
        maxLength4ToBeDecodeQueue: 7 + 30 * 30, // 待解码 NALU 队列最大长度 (fps * s) 7 + 30 * 30
        maxLength4ToBeRenderQueue: 200, // 待渲染 frame 队列最大长度 (720p每帧2M，1080p每帧3M) 200
        decodingCapacityInadequateDuration: 10, // 解码能力不足持续的时间，默认10s
        // 实际 fps 统计值／码流 fps < threshold4decodingCamacityIndequte
        // 持续 decodingCapacityInadequateDuration 秒，则判定为解码能力不足
        threshold4decodingCamacityIndequte: 0.8
      },
      {
        canvas: h5streamCanvasDom,
        audioElement: h5streamAudioDom,
        videoElement: h5streamVideoDom
      }
    )

    // 播放器初始化完毕时触发
    player.on(Events.READY, function() {
      console.log(Events.READY, arguments)
    })

    // 播放器解封装后获取到视频元数据信息时触发
    player.on(Events.MEDIAINFO, function() {
      console.log(Events.MEDIAINFO, arguments)
    })

    // 播放器开始加载数据时触发
    player.on(Events.LOADSTART, function() {
      console.log(Events.LOADSTART, arguments)
    })

    // 视频由暂停恢复为播放时触发
    player.on(Events.PLAY, function() {
      console.log(Events.PLAY, arguments)
    })

    // 播放时触发
    player.on(Events.PLAYING, function() {
      console.log(Events.PLAYING, arguments)
    })

    // 出现卡顿，需要缓存下一帧数据时触发
    player.on(Events.WAITING, function() {
      console.log(Events.WAITING, arguments)
    })

    // 视频暂停时触发
    player.on(Events.PAUSE, function() {
      console.log(Events.PAUSE, arguments)
    })

    // 播放结束时触发
    player.on(Events.ENDED, function() {
      console.log(Events.ENDED, arguments)
    })

    // 发生错误时触发
    player.on(Events.ERROR, function() {
      console.log(Events.ERROR, arguments)
    })

    // 解码能力不足时触发
    player.on(Events.RELOAD, function() {
      console.log(Events.RELOAD, arguments)
    })

    // 当音量改变时触发
    player.on(Events.VOLUMECHANGE, function() {
      console.log(Events.VOLUMECHANGE, arguments)
    })

    window.player = player
  }

  /**
   * https://github.com/numberwolf/h265web.js#能力矩阵
   * https://github.com/numberwolf/h265web.js/wiki/【说明】API使用
   * https://github.com/numberwolf/h265web.js/wiki/【说明】创建播放器
   * 1、Websocket FLV/TS/HEVC
   * 2、HTTP FLV/TS/HEVC/HLS/MP4/MOV/MKV/PS
   * 3、LIVE: FLV/TS/HEVC/HLS
   * 4、VOD: MP4/FLV/TS/MOV/MKV/PS
   */
  function createHEVCPlayer() {
    $h5streamCanvas.hide()
    $h5streamAudio.hide()
    $h5streamVideo.hide()
    $h5streamVideoBox.show()

    if (isPlayback) $gsH5streamPlayAction.show()
    else $gsH5streamPlayAction.hide()

    var windowSize = getWindowSize()
    var width = windowSize.width
    var height = windowSize.height

    var token = 'base64:QXV0aG9yOmNoYW5neWFubG9uZ3xudW1iZXJ3b2xmLEdpdGh1YjpodHRwczovL2dpdGh1Yi5jb20vbnVtYmVyd29sZixFbWFpbDpwb3JzY2hlZ3QyM0Bmb3htYWlsLmNvbSxRUTo1MzEzNjU4NzIsSG9tZVBhZ2U6aHR0cDovL3h2aWRlby52aWRlbyxEaXNjb3JkOm51bWJlcndvbGYjODY5NCx3ZWNoYXI6bnVtYmVyd29sZjExLEJlaWppbmcsV29ya0luOkJhaWR1'

    player = new265webjs(src, {
      // type: type, // mp4/hls/ts/raw265/flv 播放文件的类型,不填写自动识别
      token: token,
      player: 'h5streamVideoBox', // 播放窗口的dom的id值
      width: width,
      height: height,
      extInfo: {
        core: 0, // 0: 默认播放内核 1: 备用播放内核
        rawFps: 30, // HEVC/AVC裸流播放时候的帧率设定
        autoCrop: false, // 如果播放器配置的长宽与视频纵横比不匹配，自动裁剪黑边区域
        moovStartFlag: moovStartFlag, // Mp4 的 moov box 是否前置 关联到动态加载
        coreProbePart: 0.3, // 探测 Mp4 媒体的属性，百分比 0.0~1.0, 正常 moov 前置的文件都用0.1(10%)可以（只适用于备用播放内核)
        ignoreAudio: +!hasAudio, // 0: 带音频播放 1: 忽略音频播放(只对H265视频生效)
        probeSize: 8192, // HTTP-FLV直播模式下的探测长度
        autoPlay: autoplay, // 是否开启自动播放 HTTP-FLV 265+264、 HTTP-TS 265+264、 HLS 264
        cacheLength: 50, // 是否手动设置缓存长度 MP4 265
      }
    })

    // 媒体文件当前加载成功，可以进行播放
    player.onLoadFinish = function() {
      console.log('onLoadFinish')
    }

    // 播放器封面图加载完成
    player.onReadyShowDone = function() {
      console.log('onReadyShowDone', autoplay, player.isPlaying())

      if (autoplay && !player.isPlaying()) player.play()

      $h5streamVideo = $h5streamVideoBox.find('video').eq(0)
      h5streamVideoDom = $h5streamVideo.get(0)
    }

    // 当前正在缓存帧数据
    player.onLoadCache = function() {
      console.log('onLoadCache')
    }

    // 帧数据缓存完成
    player.onLoadCacheFinshed = function() {
      console.log('onLoadCacheFinshed')
    }

    // 播放器缓冲进度
    player.onCacheProcess = function(cachePTS) {
      // console.log('onCacheProcess', cachePTS)
    }

    // 播放器当前播放PTS时刻更新
    player.onPlayTime = function(videoPTS) {
      console.log('onPlayTime', videoPTS)
    }

    // 播放器媒体播放结束
    player.onPlayFinish = function() {
      console.log('onPlayFinish')
    }

    // 主要用于SEEK完成做一些操作
    player.onSeekFinish = function() {
      console.log('onSeekFinish')
    }

    // 播放器播放状态
    player.onPlayState = function(isPlaying) {
      console.log('onPlayState', isPlaying)
    }

    // 开启全屏
    player.onOpenFullScreen = function() {
      console.log('onOpenFullScreen')
    }

    // 关闭全屏事件
    player.onCloseFullScree = function() {
      console.log('onCloseFullScree', arguments)
    }

    // 可以利用事件回调的YUV做全屏播放
    // 需要调用 setRenderScreen 函数开启才可以收到事件回调数据
    player.onRender = function(width, height, imageBufferY, imageBufferB, imageBufferR) {
      // console.log('onRender', width, height, imageBufferY, imageBufferB, imageBufferR)
    }

    player.do()
    player.setRenderScreen(needRenderScreenYUV)

    window.player = player
  }

  /**
   * 1、MP4格式的点播视频
   * 2、HLS m3u8协议的直播视频
   */
  function createGoldVideoPlayer() {
    $h5streamCanvas.hide()
    $h5streamAudio.hide()
    $h5streamVideo.hide()
    $h5streamVideoBox.show()

    $gsH5streamPlayAction.hide()

    type = lodash.toUpper(type)

    player = new GoldPlay(h5streamVideoBoxDom, {
      type: type, // HLS MP4
      source: src,
      sourceURL: src,
      autoPlay: autoplay,
      libPath: getFilePath('/vendors/goldvideo/lib/'),
      preload: true,
      // startTime: 0,
      playbackRate: 1,
      // controlBarHeight: 48,
      maxBufferLength: 5000,
      controlBarAutoHide: !isPlayback,
      // defaultRate: { id: 0, url: '', name: '', value: '' },
      rateList: [],
      processURL(url, information) {
        if (consolelog) console.log('processURL', url, information)

        return url
      },
      // afterLoadPlaylist(sourceData) {}
    })

    player.on('play', function(instance) {
      console.log('play', instance)
    })

    player.on('pause', function(instance) {
      console.log('pause', instance)
    })

    player.on('end', function() {
      console.log('end')
    })

    player.on('seeking', function() {
      console.log('seeking')
    })

    window.player = player
  }

  function fixMimeType() {
    if (/\.mp4(?:$|\?|#)/i.test(src)) {
      isPlayback = true

      if (!type) type = 'MP4'
    } else if (/\.m3u8(?:$|\?|#)/i.test(src)) {
      if (!type) type = 'HLS'
    } else if (/\.flv(?:$|\?|#)/i.test(src)) {
      if (!type) type = 'FLV'
    }
  }

  function resizePlayer() {
    if (!player || !lodash.isFunction(player.resize)) return

    var windowSize = getWindowSize()
    var width = windowSize.width
    var height = windowSize.height

    player.resize(width, height)
  }
})
