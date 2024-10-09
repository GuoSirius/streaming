$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var DEFAULT_TITLE = 'MediaRecorder 屏幕录制'

  var getFilePath = DSW_CONSTANT.getFilePath
  var formatDuration = DSW_CONSTANT.formatDuration
  var forceSecureLink = DSW_CONSTANT.forceSecureLink
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = WindowQueryString.getQueryString()

  var filename = queryString.filename
  var timeslice = queryString.timeslice || void 0

  var video = queryString.video
  var audio = queryString.audio
  var noDesktop = queryString.noDesktop != null && !FALSITY_REGEXP.test(queryString.noDesktop)

  var mediaOptions = { video: true, audio: true, noDesktop: noDesktop }

  if (lodash.isPlainObject(video)) mediaOptions.video = video
  else if (FALSITY_REGEXP.test(video)) mediaOptions.video = false
  else if (!TRUTH_REGEXP.test(video) && lodash.isString(video)) mediaOptions.video = { deviceId: video }

  if (lodash.isPlainObject(audio)) mediaOptions.audio = audio
  else if (FALSITY_REGEXP.test(audio)) mediaOptions.audio = false
  else if (!TRUTH_REGEXP.test(audio) && lodash.isString(audio)) mediaOptions.audio = { deviceId: audio }

  var uploadUrl = queryString.uploadUrl || '/media-recorder-api/videoUpload'
  var uploadData = queryString.uploadData
  var fileField = queryString.fileField || 'file'
  var allowUploadMinDuration = queryString.allowUploadMinDuration

  if (!lodash.isPlainObject(uploadData)) {
    if (uploadData && lodash.isString(uploadData)) uploadData = { uuid: uploadData }
    else uploadData = {}
  }

  if (FALSITY_REGEXP.test(allowUploadMinDuration)) allowUploadMinDuration = 0
  else allowUploadMinDuration = +allowUploadMinDuration || 3

  var mimeType = queryString.mimeType || OPUSMediaRecorder.DEFAULT_RECORD_MIME_TYPE

  var recorderOptions = {}

  if (window.MediaRecorder && lodash.isFunction(window.MediaRecorder.isTypeSupported)) {
    if (window.MediaRecorder.isTypeSupported(mimeType)) recorderOptions.mimeType = mimeType
  }

  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var recordScreenInstance = null

  var canUpload = true

  var startTimestamp = 0
  var deltaTimestamp = 0
  var latestTimestamp = 0
  var secondTimestamp = 0
  var requestAnimationFrameId = 0

  var $document = $(document)
  var $app = $('#app')

  var $startRecord = $('#startRecord')
  var $pauseRecord = $('#pauseRecord')
  var $resumeRecord = $('#resumeRecord')
  var $stopRecord = $('#stopRecord')
  var $stopShare = $('#stopShare')

  var $recordDuration = $('#recordDuration')

  initializeMediaRecorder()

  function initializeMediaRecorder() {
    if (platform.name === IE_NAME) return alert('请使用 Chrome 等主流浏览器！！！')

    if (forceSecureLink()) return

    startConfetti()
    dealButtonStatus()

    OPUSMediaRecorder.listenMediaRecorderPing()

    recordScreenInstance = OPUSMediaRecorder.getRecordScreenInstance(mediaOptions, recorderOptions)
    window.recordScreenInstance = recordScreenInstance

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_MEDIA_ACTIVE_EVENT, function(e, stream) {
      handshakeModelEmit(OPUSMediaRecorder.RECORD_MEDIA_ACTIVE_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_MEDIA_INACTIVE_EVENT, function(e, stream) {
      stopPreview()
      stopTimekeeping()
      dealButtonStatus()

      handshakeModelEmit(OPUSMediaRecorder.RECORD_MEDIA_INACTIVE_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_DATA_AVAILABLE_EVENT, function(e, data) {
      if (consolelog) console.log('ondataavailable', e, data)

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_DATA_AVAILABLE_EVENT, data)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_START_EVENT, function(e) {
      startPreview()
      startTimekeeping()
      dealButtonStatus('start')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_START_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_PAUSE_EVENT, function(e) {
      pauseTimekeeping()
      dealButtonStatus('pause')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_PAUSE_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_RESUME_EVENT, function(e) {
      resumeTimekeeping()
      dealButtonStatus('resume')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_RESUME_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_STOP_EVENT, function(e, blob, chunkLists) {
      canUpload = secondTimestamp >= allowUploadMinDuration

      stopPreview()
      stopTimekeeping()
      dealButtonStatus('stop')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_STOP_EVENT, { blob: blob, chunkLists: chunkLists })
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_SEEKABLE_BLOB_DATA_EVENT, function(e, seekableBlob, blob, chunkLists) {
      var _filename = filename || uploadData.filename || uploadData.fileName || uploadData.uuid || dayjs().format()

      if (canUpload) uploadApi(seekableBlob, _filename)

      startPlayback(seekableBlob)

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_SEEKABLE_BLOB_DATA_EVENT, { seekableBlob: seekableBlob, blob: blob, chunkLists: chunkLists })

      if (canUpload && (consolelog || filename)) saveAs(seekableBlob, _filename)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_ERROR_EVENT, function(e, error) {
      stopPreview()
      stopTimekeeping()
      dealButtonStatus()

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_ERROR_EVENT, error)
    })

    WindowQueryString.registerBeforeUnload(function(e) {
      // destroy()

      if (!recordScreenInstance || recordScreenInstance.isInactive) return false
    })

    WindowQueryString.registerVisibilityChange(function(e, isHidden) {
      if (!needCheckVisibilityChange) return

      if (isHidden) {
        pausePreview()
        pausePlayback()
      } else if (isHidden === false) {
        resumePreview()
        resumePlayback()
      }

      if (isHidden !== false) return

      if (recordScreenInstance && !recordScreenInstance.isRecording) start()
    })

    $startRecord.on('click', function(e) {
      start()
    })

    $pauseRecord.on('click', function(e) {
      pause()
    })

    $resumeRecord.on('click', function(e) {
      resume()
    })

    $stopRecord.on('click', function(e) {
      stop()
    })

    $stopShare.on('click', function(e) {
      destroy()
    })

    recordScreenInstance.startRecord(timeslice)
  }

  function start(timeSlice) {
    timeSlice = timeSlice || timeslice

    updateRecordDuration()

    var result = recordScreenInstance.start(timeSlice)

    if (result === true) dealButtonStatus('start')
    else if (result) {
      result.then(function(mediaRecorderInstance) {
        dealButtonStatus('start')
      })
    }
  }

  function pause() {
    var result = recordScreenInstance.pause()

    if (result) dealButtonStatus('pause')
  }

  function resume(timeSlice) {
    timeSlice = timeSlice || timeslice

    var result = recordScreenInstance.resume(timeSlice)

    if (result === true) dealButtonStatus('resume')
    else if (result) {
      result.then(function(mediaRecorderInstance) {
        dealButtonStatus('resume')
      })
    }
  }

  function stop() {
    stopPreview()
    stopTimekeeping()

    var result = recordScreenInstance.stop()

    if (result) dealButtonStatus('stop')
  }

  function destroy() {
    stopPreview()
    stopTimekeeping()

    recordScreenInstance.destroy()

    dealButtonStatus('destroy')
  }

  function dealButtonStatus(action) {
    action = action || 'destroy'

    if (action === 'start' || action === 'resume') {
      $startRecord.addClass('hidden').attr('disabled', 'disabled')
      $pauseRecord.removeClass('hidden').removeAttr('disabled')
      $resumeRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopRecord.removeClass('hidden').removeAttr('disabled')
      $stopShare.removeClass('hidden').removeAttr('disabled')
    } else if (action === 'pause') {
      $startRecord.addClass('hidden').attr('disabled', 'disabled')
      $pauseRecord.addClass('hidden').attr('disabled', 'disabled')
      $resumeRecord.removeClass('hidden').removeAttr('disabled')
      $stopRecord.removeClass('hidden').removeAttr('disabled')
      $stopShare.removeClass('hidden').removeAttr('disabled')
    } else if (action === 'stop') {
      $startRecord.removeClass('hidden').removeAttr('disabled')
      $pauseRecord.addClass('hidden').attr('disabled', 'disabled')
      $resumeRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopShare.removeClass('hidden').removeAttr('disabled')
    } else {
      $startRecord.removeClass('hidden').removeAttr('disabled')
      $pauseRecord.addClass('hidden').attr('disabled', 'disabled')
      $resumeRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopShare.addClass('hidden').attr('disabled', 'disabled')
    }
  }

  function startConfetti() {
    var confetti = window.confetti
    var tsParticles = window.tsParticles

    var defaultOptions = {
      particleCount: 60,
      angle: 90,
      spread: 360,
      startVelocity: 36,
      gravity: 0.8,
      drift: 0,
      flat: false,
      ticks: 240,
      scalar: 1,
      zIndex: 0,
      disableForReducedMotion: false,
      shapes: ['square', 'circle', 'star']
    }

    if (tsParticles && lodash.isFunction(tsParticles.load)) {
      tsParticles.load({ id: 'app', options: { preset: 'fire' } })
      // tsParticles.load({ id: 'app', options: { preset: 'seaAnemone' } })

      return
    }

    if (!lodash.isFunction(confetti) || defaultOptions) return

    setInterval(function() {
      var count = lodash.random(3, 9)

      for(var i = 0; i < count; i++) {
        var particleCount = lodash.random(60, 120)

        var config = lodash.merge({}, defaultOptions, {
          particleCount: particleCount,
          angle: lodash.random(45, 135),
          spread: lodash.random(90, 360),
          startVelocity: lodash.random(36, 72),
          gravity: lodash.random(-1.2, 1.2),
          // drift: lodash.random(-60, 60),
          ticks: lodash.random(180, 240),
          scalar: lodash.random(0.1, 1),
          origin: {
            x: lodash.random(0.1, 0.9),
            y: lodash.random(0.1, 0.9)
          }
        })

        confetti(config)
      }
    }, 3000)
  }

  function startPreview() {
    // body...
  }

  function pausePreview() {
    // body...
  }

  function resumePreview() {
    // body...
  }

  function stopPreview() {
    // body...
  }

  function startPlayback() {
    // body...
  }

  function pausePlayback() {
    // body...
  }

  function resumePlayback() {
    // body...
  }

  function startTimekeeping(needResetStartTimestamp) {
    stopTimekeeping(false)

    updateTimestamp(needResetStartTimestamp)

    requestAnimationFrameId = requestAnimationFrame(function(elapsedTimestamp) {
      startTimekeeping()
    })
  }

  function updateTimestamp(needResetStartTimestamp) {
    var currentTimestamp = Date.now()

    var _deltaTimestamp = 0
    var hasStartTimestamp = !!startTimestamp

    if (needResetStartTimestamp || !hasStartTimestamp) {
      latestTimestamp = deltaTimestamp
      startTimestamp = currentTimestamp
    }

    _deltaTimestamp = currentTimestamp - startTimestamp
    deltaTimestamp = latestTimestamp + _deltaTimestamp

    if (!hasStartTimestamp && !deltaTimestamp) return

    updateRecordDuration()
  }

  function updateRecordDuration() {
    var _secondTimestamp = Math.round(deltaTimestamp / 1000)

    if (secondTimestamp && secondTimestamp === _secondTimestamp) return

    secondTimestamp = _secondTimestamp

    var recordDuration = formatDuration(secondTimestamp)

    recordDuration = ' (' + recordDuration + ')'

    $recordDuration.html(recordDuration)

    document.title = recordDuration.slice(1) + ' ' + DEFAULT_TITLE
  }

  function pauseTimekeeping() {
    stopTimekeeping(false)
  }

  function resumeTimekeeping() {
    startTimekeeping(true)
  }

  function stopTimekeeping(needStop) {
    cancelAnimationFrame(requestAnimationFrameId)

    updateTimestamp()

    startTimestamp = 0
    requestAnimationFrameId = 0

    if (needStop === false) return

    deltaTimestamp = 0
    latestTimestamp = 0
    // secondTimestamp = 0 // 会影响上传时长检测

    // $recordDuration.html('')
    // document.title = DEFAULT_TITLE
  }

  function makeMetaDataSeekable(blob) {
    var tools = EBML.tools

    var reader = new EBML.Reader()
    var decoder = new EBML.Decoder()

    return CanvasFamily.readFile(blob, true).then(function(result) {
      var _result = result.result

      var ebmlElementDetailLists = decoder.decode(_result)

      ebmlElementDetailLists.forEach(function(ebmlElementDetail) {
        reader.read(ebmlElementDetail)
      })

      reader.stop()

      var metadataArrayBuffer = tools.makeMetadataSeekable(reader.metadatas, reader.duration, reader.cues)

      var body = _result.slice(reader.metadataSize)

      var seekableBlob = new Blob([metadataArrayBuffer, body], { type: blob.type })

      return seekableBlob
    })
  }

  // 接口定义 start
  // 上传
  function uploadApi(file, filename) {
    var data = lodash.merge({ filename: filename, fileName: filename }, uploadData)

    data[fileField] = file

    if (!data.filename) data.filename = nanoid() +  + '.webm'
    if (!data.fileName) data.fileName = nanoid() +  + '.webm'

    if (data.filename && !/\.[a-z]{3,5}$/i.test(data.filename)) data.filename = data.filename + '.webm'
    if (data.fileName && !/\.[a-z]{3,5}$/i.test(data.fileName)) data.fileName = data.fileName + '.webm'

    var token = data.token || void 0
    var bearerToken = token ? 'Bearer ' + token : token

    var appToken = data.appToken || void 0
    var userToken = data.userToken || void 0

    return request({
      method: 'POST',
      url: uploadUrl,
      headers: {
        contentType: 'file',
        AppToken: appToken,
        UserToken: userToken,
        Token: token,
        Authorization: bearerToken
      },
      isUniqueRequest: false,
      data: data
    })
  }
  // 接口定义 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.start = start
  DSW_HANDSHAKE_MODEL.pause = pause
  DSW_HANDSHAKE_MODEL.resume = resume
  DSW_HANDSHAKE_MODEL.stop = stop
  DSW_HANDSHAKE_MODEL.destroy = destroy
  // postmate-iframe end
})
