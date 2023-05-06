$(function() {
  // 1、mp4格式的点播（音频需是aac格式的，其余音频格式待兼容）。
  // 2、flv格式的直播。
  var player = h265js.createPlayer({
            isLive: true
        },
        {
            maxLength4ToBeDecodeQueue: 7 + 30 * 30, //待解码NALU队列最大长度 (fps * s) 7 + 30 * 30
            maxLength4ToBeRenderQueue: 200, //待渲染frame队列最大长度 (720p每帧2M，1080p每帧3M) 200
            enableYUVrender: true,
            enableSkipFrame: false,
            disableStreamLoader: false,
            lazyLoadMaxDuration: 3 * 60,
            seekType: 'range',
            wasmFilePath: 'libqydecoder.wasm',
            // wasmFilePath: 'https://github.com/ksvc/h265webplayer/libqydecoder.wasm',
            url: 'http://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002.live.flv',
            timeToDecideWaiting: 500,       //暂停多久算卡顿, 默认500ms
            decodingCapacityInadequateDuration: 10,  //解码能力不足持续的时间，默认10s
            threshold4decodingCamacityIndequte: 0.8,     //实际fps统计值／码流fps < threshold4decodingCamacityIndequte, 持续decodingCapacityInadequateDuration秒，则判定为解码能力不足
            bufferTime: 500     //启播前缓冲视频时长（ms）
        },{
            audioElement: $('#h5streamVideo').get(0),
            // canvas: canvas,
            videoElement: $('#h5streamVideo').get(0)
        });

  var token = "base64:QXV0aG9yOmNoYW5neWFubG9uZ3xudW1iZXJ3b2xmLEdpdGh1YjpodHRwczovL2dpdGh1Yi5jb20vbnVtYmVyd29sZixFbWFpbDpwb3JzY2hlZ3QyM0Bmb3htYWlsLmNvbSxRUTo1MzEzNjU4NzIsSG9tZVBhZ2U6aHR0cDovL3h2aWRlby52aWRlbyxEaXNjb3JkOm51bWJlcndvbGYjODY5NCx3ZWNoYXI6bnVtYmVyd29sZjExLEJlaWppbmcsV29ya0luOkJhaWR1";
  var url = 'http://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002/hls.m3u8'
  // var url = 'ws://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002.live.flv'
    //var url = "res/hls/veilside.m3u8";
    //var url = "res/hls1/test.m3u8";
    //var url = "http://182.61.31.911:8080/live/livestream.flv";
    //var url = "http://127.0.0.1/live/test/hls.m3u8";

    /******** Websocket FLV/TS ********/
    // var url = "ws://127.0.0.1/live/test.flv";
    // var url = "ws://127.0.0.1/live/test.live.ts";

    /******** HTTP FLV/TS/HLS ********/
    // var url = "http://127.0.0.1/live/test.flv";
    // var url = "http://127.0.0.1/live/test.live.ts";
    // var url = "http://127.0.0.1/live/test/hls.m3u8";
    var config = {
        player: "app",
        width: 960,
        height: 540,
        // token : token,
        extInfo : {
            coreProbePart : 0.4,
            probeSize : 8192,
            ignoreAudio : 0
        }
    }; // config
    // let playerId        = config.player;
    let playerObj       = window.new265webjs(url, config);

  var player = new GoldPlay($('#app').get(0), {
    sourceURL: 'http://10.74.1.17:8088/rtp/34020000001110000002_34020000001310000002/hls.m3u8',
    // sourceURL: 'https://livecbing.alicdn.com/mediaplatform/0083f18b-3e8e-4932-8b73-b37647a0aa14_merge.m3u8',
    type: 'HLS',
    libPath: 'http://10.74.127.126/streaming/vendors/goldvideo/lib/',
    playBackRate: 1,
    rateList: []
  })
})
