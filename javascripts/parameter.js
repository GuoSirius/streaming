$(function() {
  var qs = VideoFlvJS.qs
  var lodash = VideoFlvJS.lodash

  var PLAYER_URL = 'index.html'

  var handshake = null

  var app = new Vue({
    el: '#app',
    data: function() {
      return {
        pipId: '',
        liveUrl: '',
        iframeSrc: PLAYER_URL && '',
        previewSrc: PLAYER_URL && '',
        previewPipId: '',

        isLoading: false,

        mediaLists: [],

        formModel: {
          type: 'video/flv',
          // main: 'rtsp://admin:dsw6395530@10.74.2.225',
          main: 'rtsp://admin:dsw6395530@10.74.1.72',
          leftBottom: 'rtsp://admin:dsw6395530@10.74.1.73',
          rightBottom: 'rtsp://admin:dsw6395530@10.74.1.74',
          datetimeLists: [],
          faceTracking: 'none',
          hasAudio: true,
          controls: true,
          autoplay: 'any'
        },

        formRules: {
          main: [{ required: true, message: '主画面不能为空' }]
        },

        isVisibleForPreview: false,
        isVisibleForMediaLists: false
      }
    },
    computed: {
      isHistory: function() {
        var formModel = this.formModel
        var datetimeLists = formModel.datetimeLists

        return !!datetimeLists && !lodash.isEmpty(datetimeLists)
      }
    },
    watch: {
      iframeSrc: function(val, oldVal) {
        if (!val) {
          handshake = null

          return
        }

        this.$nextTick(function() {
          initializePostmate(val)
        })
      }
    },
    created: function() {
      this.bindEvents()
    },
    methods: {
      bindEvents: function() {
        var self = this

        window.addEventListener('beforeunload', function(e) {
          self.destroyMediaHandler()
        }, { once: true })

        window.addEventListener('unload', function(e) {
          self.destroyMediaHandler()
        }, { once: true })
      },
      mediaListHandler: function() {
        this.getSynthesisMediaLists()

        this.isVisibleForMediaLists = true
      },
      generateMediaHandler: function() {
        var self = this

        var $refs = this.$refs
        var formModel = this.formModel
        var isHistory = this.isHistory

        var form = $refs.form

        var type = formModel.type
        var hasAudio = formModel.hasAudio
        var controls = formModel.controls
        var autoplay = formModel.autoplay

        var datetimeLists = formModel.datetimeLists
        var startDatetime = datetimeLists ? datetimeLists[0] : void 0
        var endDatetime = datetimeLists ? datetimeLists[1] : void 0

        var faceTracking = formModel.faceTracking
        var needFaceApi = void 0
        var needTracking = void 0

        if (faceTracking === 'tracking') needTracking = true
        else if (faceTracking === 'recogniting') needFaceApi = true

        var getMediaRequest = getSynthesisMedia

        if (isHistory) getMediaRequest = getHistoryMedia

        form.validate(function (isValid) {
          if (!isValid) return

          self.isLoading = true

          self.destroyMediaHandler(true)
            .then(function() {
              self.isLoading = true

              return getMediaRequest(formModel)
            })
            .then(function(result) {
              var data = result.data || {}
              var message = result.message

              var pipId = data.pipId
              var liveUrl = data.liveUrl
              var rtcLiveUrl = data.rtcLiveUrl

              var _liveUrl = liveUrl || rtcLiveUrl

              if (!_liveUrl) {
                self.pipId = ''
                self.liveUrl = ''
                self.iframeSrc = ''

                self.$message.warning(message || '暂无视频')

                return
              }

              if (type === 'video/webrtc-flv' || !liveUrl) {
                if (rtcLiveUrl) _liveUrl = rtcLiveUrl
                else _liveUrl = _liveUrl.replace(/:\d+/, '').replace(/\.flv$/i, '')

                _liveUrl = _liveUrl.replace(/^https?/i, 'webrtc')
              }

              self.pipId = pipId
              self.liveUrl = _liveUrl
              self.iframeSrc = PLAYER_URL + '?' + qs.stringify({
                src: _liveUrl,
                type: type,
                hasAudio: hasAudio,
                controls: controls,
                autoplay: autoplay,
                needFaceApi: needFaceApi,
                needTracking: needTracking,
                startDatetime: startDatetime,
                endDatetime: endDatetime
              })

              self.$message.success('视频生成成功: ' + pipId)
            })
            .catch(function(error) {
              self.pipId = ''
              self.liveUrl = ''
              self.iframeSrc = ''

              self.$message.error(error.message)
            })
            .finally(function() {
              self.isLoading = false
            })
        })
      },
      destroyMediaHandler: function(isPreparing, pipId) {
        var self = this

        var _pipId = pipId || this.pipId

        if (!_pipId) return Promise.resolve()

        this.isLoading = !pipId

        return this.destroySynthesisMedia(_pipId)
          .then(function() {
            if (!isPreparing) {
              self.pipId = ''
              self.liveUrl = ''
              self.iframeSrc = ''
            }

            self.$message.success('视频销毁成功: ' + _pipId)
          })
          .finally(function() {
            self.isLoading = !!isPreparing && !pipId
          })
      },
      destroySynthesisMedia: function(pipId) {
        return destroySynthesisMedia(pipId)
      },
      getSynthesisMediaLists: function() {
        var self = this

        return getSynthesisMediaLists()
          .then(function(result) {
            var data = result.data || []

            data.forEach(function(item) {
              item.alive = !!item.alive
            })

            self.mediaLists = data
          })
      },
      refreshMediaListHandler: function() {
        this.getSynthesisMediaLists()
      },
      previewHandler: function(row, isWebRTC) {
        var self = this

        isWebRTC = !!isWebRTC

        var pipId = row.pipId
        var liveUrl = row.liveUrl
        var rtcLiveUrl = row.rtcLiveUrl

        var type = 'video/flv'
        var autoplay = 'any'
        var previewSrc = liveUrl

        if (isWebRTC) {
          type = 'video/webrtc-flv'
          previewSrc = rtcLiveUrl
        }

        if (!previewSrc) {
          self.$message.warning('预览地址不存在')

          return
        }

        previewSrc = PLAYER_URL + '?' + qs.stringify({
          src: previewSrc,
          type: type,
          autoplay: autoplay
        })

        this.previewSrc = previewSrc
        this.previewPipId = pipId
        this.isVisibleForPreview = !!previewSrc
      },
      destroyHandler: function(row, pipId) {
        var self = this

        pipId = pipId || this.pipId

        var _pipId = row && row.pipId

        return this.$confirm('你确定要销毁这个视频吗？' + _pipId, '温馨提示', {
          center: false,
          roundButton: true,
          distinguishCancelAndClose: true
        }).then(function(action) {
          return self.destroyMediaHandler(_pipId !== pipId, _pipId)
            .then(function() {
              self.getSynthesisMediaLists()

              self.$message.success('视频删除成功: ' + _pipId)
            })
            .catch(function(error) {
              self.$message.error(error.message)

              return Promise.reject(error)
            })
        })
      },
      destroyPreviewHandler: function() {
        var self = this

        var pipId = this.previewPipId

        this.destroyHandler({ pipId: pipId }, -1).then(function() {
          self.isVisibleForPreview = false
        })
      },
      closePreviewHandler: function() {
        this.previewSrc = ''
        this.previewPipId = ''
      }
    }
  })

  function initializePostmate(src) {
    if (handshake || !window.PostmateIframe) return handshake

    var PostmateIframe = window.PostmateIframe
    PostmateIframe = PostmateIframe.PostmateIframe || PostmateIframe

    src = src || PLAYER_URL

    var $streamPlayerIframe = $('#streamPlayerIframe')
    var streamPlayerIframeDom = $streamPlayerIframe.get(0)

    handshake = new PostmateIframe({
      container: streamPlayerIframeDom,
      url: src
    })

    handshake.then(function(child) {
      console.log('child', child)
    })

    window.handshake = handshake
  }
})
