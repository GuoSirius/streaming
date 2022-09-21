// @ts-nocheck
+ function (global, doc, $, undefined) {
  // 定义类
  function GsH5Stream(el, options) {
    if (!(this instanceof GsH5Stream)) return new GsH5Stream(el, options)
    this.el = el
    this.h5stream = null
    this.$player = null

    this.isPlaying = false
    this.totalDuration = 0
    this.elapsedDuration = 0
    this.playbackSession = ''
    this.supportPlayback = false
    this.isFromPaused = false

    var $el = $(el)
    var dataOptions = $el.data('options')
    var subDataOptions = {}

    try {
      dataOptions = JSON.parse(dataOptions)
    } catch (e) {
      dataOptions = $.isPlainObject(dataOptions) ? dataOptions : {}
    }

    $.each($el.data(), function (key, value) {
      var jsonValue = ''
      var jsonOptions = {}

      if (key === 'options') return

      try {
        jsonValue = JSON.parse(value)
      } catch (e) {
        jsonValue = value
      }

      jsonOptions[key] = jsonValue

      subDataOptions = $.extend(true, subDataOptions, jsonOptions)
    })

    dataOptions = $.extend(true, subDataOptions, dataOptions)

    this.settings = $.extend(true, {}, GsH5Stream.defaults, dataOptions, options || {})

    privateMethod.initialize.call(this)
  }

  // 默认配置
  GsH5Stream.defaults = {
    autoplay: false,
    fakeToken: 'sirius-caiwu', // 用于不支持回放的的场景下，用后台生成的一次性Token，进行回放
    readyCallback: void 0,
    operateCallback: void 0,
    pbOptions: {
      showposter: 'true', // 'true' OR 'false' ，是否显示 poster
      autoplay: 'true', // 'true' OR 'false' ，是否 自动播放
      serverpb: 'false', // 'true'： 从 h5s 的录像记录中回放，两种回放方式； 'false'： 从 NVR 中回放，仅按时间回放
      begintime: '', // 具体时间： '2019-03-23T120101+08:00' ，按时间回放； '0'： 按文件名回放
      endtime: '', // 具体时间： '2019-03-23T150101+08:00' ，按时间回放； '0'： 按文件名回放
      // filename: '', // 回放文件名： 'device1--35-db72f624-050a-42b9-92fa-453875804453.mp4'
      callback: null, // (event: string, userdata: object) => void
      userdata: '' // user data
    },
    h5streamOptions: {
      consolelog: 'false',
      // videoid: '', // 优先使用
      // videodom: '',
      protocol: global.location.protocol,
      host: global.location.host,
      rootpath: '/',
      token: 'sirius-caiwu',
      session: 'c1782caf-b670-42d8-ba90-2244d0b0ee83', // session got from login
      hlsver: 'v1', // v1 is for ts, v2 is for fmp4
      streamprofile: 'main',
      // pbconf: {}
    }
  }

  // 常量配置
  GsH5Stream.GS_H5STREAM_INSTANCE = 'gs-h5stream-instance'
  GsH5Stream.GS_PB_EVENT_TIME_TYPE = 'H5S_EVENT_PB_TIME'
  GsH5Stream.GS_PB_EVENT_POS_TYPE = 'H5S_EVENT_PB_POS'
  GsH5Stream.GS_PB_EVENT_SESSION_TYPE = 'H5S_EVENT_PB_SESSION_ID'
  GsH5Stream.GS_PLAY_SPEED_LISTS = [0.5, 1, 2, 4, 8, 16]

  // 实现静态方法 和 属性
  $.extend(true, GsH5Stream, {})

  // 实现公有方法 和 属性
  $.extend(true, GsH5Stream.prototype, {
    play: function (isNormal) {
      var $player = this.$player
      var player = $player.get(0)
      var operateCallback = this.settings.operateCallback
      var h5streamOptions = this.settings.h5streamOptions
      var autoplay = this.settings.autoplay
      var canPlay = autoplay || isNormal !== false
      var isFromPaused = this.isFromPaused

      if (!player || !player.paused) return

      // 20200612 历史回放的暂停恢复
      if (isFromPaused) {
        this.resume()

        return
      }

      if (isNormal !== false) {
        canPlay && player.play()
        this.stop(false)
      } else if (autoplay) {
        this.$player.attr('muted', 'muted')
        this.$player.attr('autoplay', 'autoplay')
      }

      try {
        this.h5stream = H5sPlayerCreate(h5streamOptions)
      } catch (e) {
        this.h5stream = null
        new Error('Please import h5stream!')
      }

      if (this.h5stream && canPlay) {
        this.h5stream.connect()

        // 20200611 开始播放后，切换各种播放状态
        privateMethod.switchPlayStatus.call(this, true)

        if ($.type(operateCallback) === 'function') operateCallback.call(this, 'playing')
      }
    },
    resume: function() {
      var $player = this.$player
      var player = $player.get(0)

      this.isFromPaused = false

      player.play()
      this.h5stream.resume()

      // 20200611 开始播放后，切换各种播放状态
      privateMethod.switchPlayStatus.call(this, true)
    },
    pause: function() {
      var $player = this.$player
      var player = $player.get(0)

      this.isFromPaused = true

      player.pause()
      this.h5stream.pause()

      // 20200611 开始播放后，切换各种播放状态
      privateMethod.switchPlayStatus.call(this, false)
    },
    stop: function (isNormal) {
      var $player = this.$player
      var player = $player.get(0)
      var operateCallback = this.settings.operateCallback

      if (this.h5stream) {
        this.h5stream.disconnect()
        delete this.h5stream
        this.h5stream = null
      }

      if (isNormal !== false && player && !player.paused) {
        player.pause()

        // 销毁视频链接，否则实际已切换，但看上去没有变化
        // $player.prop('src', '')

        // 20200611 开始播放后，切换各种播放状态
        privateMethod.switchPlayStatus.call(this, false)

        if ($.type(operateCallback) === 'function') operateCallback.call(this, 'paused')
      }
    },
    speed: function(speed) {
      var h5stream = this.h5stream

      if (!speed || !h5stream) return

      h5stream.speed(speed)
    },
    seek: function(deltaSeconds) {
      var h5stream = this.h5stream

      if (!deltaSeconds || !h5stream) return

      h5stream.seek(deltaSeconds)
    },
    destroy: function () {
      this.stop()

      privateMethod.unbindEvents.call(this)
    }
  })

  // 实现私有方法 和 属性
  var privateMethod = {
    initialize: function () {
      var that = this
      var el = this.el
      var $el = $(el)

      var settings = this.settings
      var readyCallback = settings.readyCallback
      var h5streamOptions = settings.h5streamOptions

      if (!h5streamOptions.videodom && !h5streamOptions.videoid) {
        if ($el.is('video')) h5streamOptions.videodom = el
        else h5streamOptions.videodom = $el.find('video').get(0)

        if (!h5streamOptions.videodom) h5streamOptions.videodom = $('<video></video>').appendTo(el).get(0)
      }

      if (h5streamOptions.videodom) this.$player = $(h5streamOptions.videodom)
      else if (h5streamOptions.videoid) this.$player = $('#' + h5streamOptions.videoid)

      // 20200611 新增 回放 参数 初始化
      privateMethod.initializePlayback.call(this)

      if (this.$player && this.$player.is('video')) {
        // 20200610 新增 HTML 结构化
        $el.empty().append(this.$player)
        privateMethod.htmlStructured.call(this)

        this.$player.css({
          maxWidth: '100%',
          maxHeight: '100%'
        })

        if (H5siOS && (H5siOS() === true || H5sSafariBrowser() === true)) this.$player.prop("controls", true)

        that.play(false)

        if ($.type(readyCallback) === 'function') readyCallback.call(this)
      } else throw new Error('Please assign player first!')
    },
    initializePlayback: function() {
      var settings = this.settings
      var pbOptions = settings.pbOptions
      var h5streamOptions = settings.h5streamOptions

      var begintime = pbOptions.begintime
      var endtime = pbOptions.endtime

      // 虽然文档支持 windows10 的 IE11，但是 由于 arrow、async 等因素，目前只能在 Chrome 上使用
      if (!begintime || !endtime || !H5sChromeBrowser()) return

      var begintime = pbOptions.begintime
      var endtime = pbOptions.endtime

      var startTimestamp = new Date(begintime)
      var endTimestamp = new Date(endtime)

      startTimestamp = startTimestamp.getTime()
      endTimestamp = endTimestamp.getTime()

      var totalDuration = endTimestamp - startTimestamp
      totalDuration = Math.max(0, totalDuration)
      totalDuration = Math.floor((totalDuration / 1000)) || 0

      this.totalDuration = totalDuration
      this.supportPlayback = true

      pbOptions.callback = privateMethod.playBackCallback.bind(this)

      h5streamOptions.pbconf = pbOptions
    },
    playBackCallback: function(e, userData) {
      var settings = this.settings
      var pbOptions = settings.pbOptions

      var event = JSON.parse(e)

      var type = event.type
      var payloadTime = event.pbTime || {}
      var payloadSession = event.pbSessionId || {}

      var begintime = pbOptions.begintime
      var strTime = payloadTime.strTime

      if (type === GsH5Stream.GS_PB_EVENT_TIME_TYPE) {
        var startTimestamp = new Date(begintime)
        var endTimestamp = new Date(strTime)

        startTimestamp = startTimestamp.getTime()
        endTimestamp = endTimestamp.getTime()

        var totalDuration = endTimestamp - startTimestamp
        totalDuration = Math.max(0, totalDuration)
        totalDuration = Math.floor((totalDuration / 1000)) || 0

        // 只推送 [begintime, endtime) 区间的数据，所以要 +1
        totalDuration += 1

        this.elapsedDuration = totalDuration

        privateMethod.setElapsedDuratuon.call(this)

        // 已经播放完成
        if (this.elapsedDuration === this.totalDuration) {
          this.stop()
        }
      } else if (type === GsH5Stream.GS_PB_EVENT_SESSION_TYPE) {
        this.playbackSession = payloadSession.strSession
      }
    },
    htmlStructured: function() {
      var $player = this.$player
      var totalDuration = this.totalDuration
      var supportPlayback = this.supportPlayback

      var screenfull = window.screenfull || null

      privateMethod.unbindEvents.call(this)

      var $h5streamWrapper = $player.parent()
      $h5streamWrapper.addClass('gs-h5stream-wrapper')

      var $h5streamPlayer = $('<div></div>')
      $h5streamPlayer.addClass('gs-h5stream-player').append($player).appendTo($h5streamWrapper)

      var $h5streamPlayPause = $('<div></div>')
      var $h5streamPlayPauseIcon = $('<img/>')
      $h5streamPlayPause.addClass('gs-h5stream-play-pause').append($h5streamPlayPauseIcon).appendTo($h5streamWrapper)
      $h5streamPlayPauseIcon.addClass('gs-h5stream-play-pause-icon').attr({
        src: './img/media_play_pause_resume.png',
        alt: '播放图标'
      })

      var $h5streamPlayAction = $('<div></div>')
      $h5streamPlayAction.addClass('gs-h5stream-play-action').appendTo($h5streamWrapper)

      var $h5streamActionLeft = $('<div></div>')
      $h5streamActionLeft.addClass('gs-h5stream-action-left').appendTo($h5streamPlayAction)

      var $h5streamActionPlayPause = $('<div></div>')
      var $actionPlayPauseIcon = $('<i></i>')
      $h5streamActionPlayPause.addClass('gs-h5stream-action-play-pause').append($actionPlayPauseIcon).appendTo($h5streamActionLeft)
      $actionPlayPauseIcon.addClass('iconfont icon-Play')

      var $h5streamActionProgress = $('<div></div>')
      $h5streamActionProgress.addClass('gs-h5stream-action-progress').appendTo($h5streamActionLeft)

      var $h5streamActionTotalDuration = $('<div></div>')
      totalDuration = privateMethod.formatDuration(totalDuration)
      $h5streamActionTotalDuration.addClass('gs-h5stream-action-total-duration').appendTo($h5streamActionProgress).text(totalDuration)

      var $h5streamActionProgressBar = $('<div></div>')
      $h5streamActionProgressBar.addClass('gs-h5stream-action-progress-bar').appendTo($h5streamActionProgress)

      var $h5streamActionPercentBar = $('<div></div>')
      var $h5streamActionProgressDot = $('<span></span>')
      $h5streamActionPercentBar.addClass('gs-h5stream-action-percent-bar').css('width', '0%')
      $h5streamActionProgressDot.addClass('gs-h5stream-action-progress-dot').css('left', '0%')
      $h5streamActionProgressBar.append($h5streamActionPercentBar).append($h5streamActionProgressDot)

      var $h5streamActionElapsedDuration = $('<div></div>')
      $h5streamActionElapsedDuration.addClass('gs-h5stream-action-elapsed-duration').appendTo($h5streamActionProgress).text('00:00')

      var $h5streamActionRight = $('<div></div>')
      $h5streamActionRight.addClass('gs-h5stream-action-right').appendTo($h5streamPlayAction)

      var $h5streamActionSpeed = $('<div></div>')
      var $h5streamSelect = $('<select></select>')
      var optionHtml = ''
      GsH5Stream.GS_PLAY_SPEED_LISTS.forEach(function(speed) {
        optionHtml += '<option value="' + speed + '">' + speed + ' X</option>'
      })
      $h5streamSelect.addClass('gs-h5stream-select').html(optionHtml).val(1)
      $h5streamActionSpeed.addClass('gs-h5stream-action-speed').append($h5streamSelect).appendTo($h5streamActionRight)

      var $h5streamFullscreenButton = $('<button></button>')
      var $fullscreenIcon = $('<i></i>')
      $h5streamFullscreenButton.addClass('gs-h5stream-control-button').append($fullscreenIcon).appendTo($h5streamActionRight)
      $fullscreenIcon.addClass('iconfont icon-fullScreen')

      if (!supportPlayback) $h5streamPlayAction.hide()

      if (!screenfull) $h5streamFullscreenButton.hide()

      // 需要操作的 DOM 节点
      this.$h5streamWrapper = $h5streamWrapper
      this.$h5streamPlayer = $h5streamPlayer
      this.$h5streamPlayPause = $h5streamPlayPause
      this.$h5streamActionPlayPause = $h5streamActionPlayPause
      this.$actionPlayPauseIcon = $actionPlayPauseIcon
      this.$h5streamActionTotalDuration = $h5streamActionTotalDuration
      this.$h5streamActionProgressBar = $h5streamActionProgressBar
      this.$h5streamActionPercentBar = $h5streamActionPercentBar
      this.$h5streamActionProgressDot = $h5streamActionProgressDot
      this.$h5streamActionElapsedDuration = $h5streamActionElapsedDuration
      this.$h5streamSelect = $h5streamSelect
      this.$h5streamFullscreenButton = $h5streamFullscreenButton

      privateMethod.bindEvents.call(this)
    },
    switchPlayStatus: function(isPlaying) {
      var $h5streamPlayPause = this.$h5streamPlayPause
      var $actionPlayPauseIcon = this.$actionPlayPauseIcon

      if (isPlaying) {
        $h5streamPlayPause.hide()
        $actionPlayPauseIcon.removeClass('icon-Play').addClass('icon-Pause')
      } else {
        $h5streamPlayPause.show()
        $actionPlayPauseIcon.removeClass('icon-Pause').addClass('icon-Play')
      }

      this.isPlaying = isPlaying
    },
    setElapsedDuratuon: function() {
      var totalDuration = this.totalDuration || 1
      var elapsedDuration =this.elapsedDuration

      var $h5streamActionPercentBar = this.$h5streamActionPercentBar
      var $h5streamActionProgressDot = this.$h5streamActionProgressDot
      var $h5streamActionElapsedDuration = this.$h5streamActionElapsedDuration

      var progressPercent = (elapsedDuration / totalDuration) * 100

      elapsedDuration = privateMethod.formatDuration(elapsedDuration)

      $h5streamActionPercentBar.css('width', progressPercent + '%')
      $h5streamActionProgressDot.css('left', progressPercent + '%')
      $h5streamActionElapsedDuration.text(elapsedDuration)
    },
    bindEvents: function() {
      var that = this

      var $player = this.$player
      var player = $player.get(0)

      var $h5streamPlayer = this.$h5streamPlayer
      var $h5streamPlayPause = this.$h5streamPlayPause
      var $h5streamActionPlayPause = this.$h5streamActionPlayPause

      var $h5streamActionProgressBar = this.$h5streamActionProgressBar

      var $h5streamSelect = this.$h5streamSelect
      var $h5streamFullscreenButton = this.$h5streamFullscreenButton

      var supportPlayback = this.supportPlayback

      // 绑定 播放事件
      $h5streamPlayer.on('click', function(e) {
        e.stopPropagation()

        if (player.paused) that.play()
        else {
          if (supportPlayback) that.pause()
          else that.stop()
        }
      })

      $h5streamPlayPause.on('click', function(e) {
        e.stopPropagation()

        $h5streamPlayer.triggerHandler('click')
      })

      $h5streamActionPlayPause.on('click', function(e) {
        e.stopPropagation()

        $h5streamPlayer.triggerHandler('click')
      })

      // 绑定 进度条事件
      $h5streamActionProgressBar.on('click', function(e) {
        e.stopPropagation()

        var target = this
        var totalDuration = that.totalDuration

        var clientX = e.clientX
        var clientRect = target.getBoundingClientRect()
        var left = clientRect.left
        var width = clientRect.width

        var deltaX = Math.max(0, clientX - left)
        var deltaSeconds = Math.ceil((deltaX / width) * totalDuration)

        that.elapsedDuration = deltaSeconds

        privateMethod.setElapsedDuratuon.call(that)

        that.seek(deltaSeconds)
      })

      // 绑定 倍速事件
      $h5streamSelect.on('change', function(e) {
        var $this = $(this)

        var speed = $this.val()

        that.speed(speed)
      })

      // 绑定 全屏事件
      $h5streamFullscreenButton.on('click', function(e) {
        e.stopPropagation()

        var $h5streamWrapper = that.$h5streamWrapper

        var h5streamWrapper = $h5streamWrapper.get(0)

        var screenfull = window.screenfull || null

        if (screenfull && screenfull.isEnabled) {
          if (screenfull.isFullscreen) screenfull.exit()
          else screenfull.request(h5streamWrapper)
        }
      })
    },
    unbindEvents: function() {
      var $h5streamPlayer = this.$h5streamPlayer
      var $h5streamPlayPause = this.$h5streamPlayPause
      var $h5streamActionPlayPause = this.$h5streamActionPlayPause

      var $h5streamActionProgressBar = this.$h5streamActionProgressBar

      var $h5streamSelect = this.$h5streamSelect
      var $h5streamFullscreenButton = this.$h5streamFullscreenButton

      // 只要第一个不存在，其它的都还不会存在的
      if (!$h5streamPlayer) return

      // 解绑 播放事件
      $h5streamPlayer.off()
      $h5streamPlayPause.off()
      $h5streamActionPlayPause.off()

      // 解绑 进度条事件
      $h5streamActionProgressBar.off()

      // 解绑 倍速事件
      $h5streamSelect.off()

      // 解绑 全屏事件
      $h5streamFullscreenButton.off()
    },
    formatDuration: function(duration) {
      var time = 0
      var times = []

      duration = Math.floor(duration) || 0

      do {
        time = duration % 60

        if (time < 10) time = '0' + time

        times.unshift(time)
        duration = duration / 60
        duration = Math.floor(duration)
      } while (duration)

      if (times.length === 1) times.unshift('00')

      return times.join(':')
    }
  }

  window.privateMethod = privateMethod

  // 挂载方法
  $.fn.extend({
    h5stream: function (options, force) {
      var argv = Array.prototype.slice.call(arguments, 1)

      if ($.type(options) === 'boolean') {
        force = options;
        options = {};
      }

      options = options || {}

      return this.each(function (index, item) {
        var instance = $(this).data(GsH5Stream.GS_H5STREAM_INSTANCE)

        if ($.type(options) === 'object' && (!(instance instanceof GsH5Stream) || force === true)) {
          if (force === true) {
            if (instance && $.type(instance.destroy) === 'function') instance.destroy()
          }

          instance = new GsH5Stream(this, options)
          $(this).data(GsH5Stream.GS_H5STREAM_INSTANCE, instance)
        }

        if (instance && $.type(options) === 'string') {
          if (instance[options] !== void 0) {
            if ($.type(instance[options]) === 'function') instance[options].apply(instance, argv)
            else return instance[options]
          } else if (instance.h5stream && instance.h5stream[options] !== void 0) {
            if ($.type(instance.h5stream[options]) === 'function') instance.h5stream[options].apply(instance.h5stream, argv)
            else return instance.h5stream[options]
          }
        }
      });
    }
  });

  // 自动调用
  $(function () {
    $('[data-toggle="gs-h5stream"]').h5stream();
  });

}(window, document, jQuery)
