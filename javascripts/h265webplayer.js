$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = parse(location.search.slice(1))

  var src = queryString.playSrc || queryString.src
  var type = queryString.mimeType || queryString.type

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var hasAudio = !FALSITY_REGEXP.test(queryString.hasAudio)
  var useWebRTC = !FALSITY_REGEXP.test(queryString.useWebRTC)
  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay) && muted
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

  var player = null

  var isPlaying = false
  var isFromEvent = false
  var isMouseDown = false
  var hasHiddenTab = false
  var isAbruptChange = false
  var previousDeltaTime = -1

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
  var $gsH5streamPtzControl = $('#gsH5streamPtzControl')

  var $gsH5streamControlFullscreen = $('#gsH5streamControlFullscreen')
  var $gsH5streamControlFullscreenIcon = $('#gsH5streamControlFullscreenIcon')

  var $gsH5streamControlClose = $('#gsH5streamControlClose')
  // 流媒体控制 end

  var appDom = $app.get(0)
  var h5streamVideoDom = $h5streamVideo.get(0)
  var h5streamVideoBoxDom = $h5streamVideoBox.get(0)

  /**
   * 1、MP4格式的点播视频（音频需是 AAC 格式的，其余音频格式待兼容）
   * 2、FLV http-flv协议的直播视频
   */
  function createKingsoftCloudPlayer() {
  }

  // https://github.com/numberwolf/h265web.js#能力矩阵
  function createHEVCPlayer() {}

  /**
   * 1、MP4格式的点播视频
   * 2、HLS m3u8协议的直播视频
   */
  function createGoldVideoPlayer() {}

  // var player = h265js.createPlayer({
  //           isLive: true
  //       },
  //       {
  //           maxLength4ToBeDecodeQueue: 7 + 30 * 30, //待解码NALU队列最大长度 (fps * s) 7 + 30 * 30
  //           maxLength4ToBeRenderQueue: 200, //待渲染frame队列最大长度 (720p每帧2M，1080p每帧3M) 200
  //           enableYUVrender: true,
  //           enableSkipFrame: false,
  //           disableStreamLoader: false,
  //           lazyLoadMaxDuration: 3 * 60,
  //           seekType: 'range',
  //           wasmFilePath: 'libqydecoder.wasm',
  //           // wasmFilePath: 'https://github.com/ksvc/h265webplayer/libqydecoder.wasm',
  //           url: 'http://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002.live.flv',
  //           timeToDecideWaiting: 500,       //暂停多久算卡顿, 默认500ms
  //           decodingCapacityInadequateDuration: 10,  //解码能力不足持续的时间，默认10s
  //           threshold4decodingCamacityIndequte: 0.8,     //实际fps统计值／码流fps < threshold4decodingCamacityIndequte, 持续decodingCapacityInadequateDuration秒，则判定为解码能力不足
  //           bufferTime: 500     //启播前缓冲视频时长（ms）
  //       },{
  //           audioElement: $('#h5streamVideo').get(0),
  //           // canvas: canvas,
  //           videoElement: $('#h5streamVideo').get(0)
  //       });

  // var token = "base64:QXV0aG9yOmNoYW5neWFubG9uZ3xudW1iZXJ3b2xmLEdpdGh1YjpodHRwczovL2dpdGh1Yi5jb20vbnVtYmVyd29sZixFbWFpbDpwb3JzY2hlZ3QyM0Bmb3htYWlsLmNvbSxRUTo1MzEzNjU4NzIsSG9tZVBhZ2U6aHR0cDovL3h2aWRlby52aWRlbyxEaXNjb3JkOm51bWJlcndvbGYjODY5NCx3ZWNoYXI6bnVtYmVyd29sZjExLEJlaWppbmcsV29ya0luOkJhaWR1";
  // var url = 'http://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002/hls.m3u8'
  // // var url = 'ws://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002.live.flv'
  //   //var url = "res/hls/veilside.m3u8";
  //   //var url = "res/hls1/test.m3u8";
  //   //var url = "http://182.61.31.911:8080/live/livestream.flv";
  //   //var url = "http://127.0.0.1/live/test/hls.m3u8";

  //   /******** Websocket FLV/TS ********/
  //   // var url = "ws://127.0.0.1/live/test.flv";
  //   // var url = "ws://127.0.0.1/live/test.live.ts";

  //   /******** HTTP FLV/TS/HLS ********/
  //   // var url = "http://127.0.0.1/live/test.flv";
  //   // var url = "http://127.0.0.1/live/test.live.ts";
  //   // var url = "http://127.0.0.1/live/test/hls.m3u8";
  //   var config = {
  //       player: "app",
  //       width: 960,
  //       height: 540,
  //       // token : token,
  //       extInfo : {
  //           coreProbePart : 0.4,
  //           probeSize : 8192,
  //           ignoreAudio : 0
  //       }
  //   }; // config
  //   // let playerId        = config.player;
  //   let playerObj       = window.new265webjs(url, config);


  var player = new GoldPlay($('#app').get(0), {
    sourceURL: "https://omc3i.codesandbox.io/ts/playlist.m3u8",
    // libPath: "https://omc3i.codesandbox.io/",
    // sourceURL: 'http://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002/hls.m3u8',
    // sourceURL: 'https://livecbing.alicdn.com/mediaplatform/0083f18b-3e8e-4932-8b73-b37647a0aa14_merge.m3u8',
    type: 'HLS',
    libPath: 'http://10.74.127.126/streaming/vendors/goldvideo/lib/',
    playBackRate: 1,
    rateList: []
  })
})
