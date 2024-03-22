$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var getFilePath = DSW_CONSTANT.getFilePath

  var queryString = WindowQueryString.getQueryString()

  var filename = queryString.filename
  var timeslice = queryString.timeslice || void 0

  var video = queryString.video
  var audio = queryString.audio
  var noDesktop = queryString.noDesktop != null && !FALSITY_REGEXP.test(queryString.noDesktop)

  var mediaOptions = { video: true, audio: true, noDesktop: noDesktop }

  if (lodash.isPlainObject(video)) mediaOptions.video = video
  else if (FALSITY_REGEXP.test(video)) mediaOptions.video = false

  if (lodash.isPlainObject(audio)) mediaOptions.audio = audio
  else if (FALSITY_REGEXP.test(audio)) mediaOptions.audio = false

  var uploadUrl = queryString.uploadUrl || '/media-recorder-api/upload'
  var uploadData = queryString.uploadData
  var fileField = queryString.fileField || 'file'

  if (!lodash.isPlainObject(uploadData)) {
    if (uploadData && lodash.isString(uploadData)) uploadData = { uuid: uploadData }
    else uploadData = {}
  }

  var mimeType = queryString.mimeType || OPUSMediaRecorder.DEFAULT_RECORD_MIME_TYPE

  var recorderOptions = {}

  if (window.MediaRecorder && lodash.isFunction(window.MediaRecorder.isTypeSupported)) {
    if (window.MediaRecorder.isTypeSupported(mimeType)) recorderOptions.mimeType = mimeType
  }

  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var recordScreenInstance = null

  var $document = $(document)
  var $app = $('#app')

  var $startRecord = $('#startRecord')
  var $pauseRecord = $('#pauseRecord')
  var $resumeRecord = $('#resumeRecord')
  var $stopRecord = $('#stopRecord')
  var $stopShare = $('#stopShare')

  initializeMediaRecorder()

  function initializeMediaRecorder() {
    if (!/^\s*https:\/\//i.test(location.href)) {
      location.href = location.href.replace(/^\s*[^:]+/i, 'https')
    }

    dealButtonStatus()

    OPUSMediaRecorder.listenMediaRecorderPing()

    recordScreenInstance = OPUSMediaRecorder.getRecordScreenInstance(mediaOptions, recorderOptions)
    window.recordScreenInstance = recordScreenInstance

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_MEDIA_ACTIVE_EVENT, function(e, stream) {
      handshakeModelEmit(OPUSMediaRecorder.RECORD_MEDIA_ACTIVE_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_MEDIA_INACTIVE_EVENT, function(e, stream) {
      dealButtonStatus()

      handshakeModelEmit(OPUSMediaRecorder.RECORD_MEDIA_INACTIVE_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_DATA_AVAILABLE_EVENT, function(e, data) {
      if (consolelog) console.log('ondataavailable', e, data)

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_DATA_AVAILABLE_EVENT, data)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_START_EVENT, function(e) {
      dealButtonStatus('start')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_START_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_PAUSE_EVENT, function(e) {
      dealButtonStatus('pause')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_PAUSE_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_RESUME_EVENT, function(e) {
      dealButtonStatus('resume')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_RESUME_EVENT)
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_STOP_EVENT, function(e, blob, chunkLists) {
      dealButtonStatus('stop')

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_STOP_EVENT, { blob: blob, chunkLists: chunkLists })
    })

    recordScreenInstance.on(OPUSMediaRecorder.RECORD_SCREEN_SEEKABLE_BLOB_DATA_EVENT, function(e, seekableBlob, blob, chunkLists) {
      var _filename = filename || uploadData.filename || uploadData.uuid || dayjs().format()

      uploadApi(seekableBlob, _filename)

      handshakeModelEmit(OPUSMediaRecorder.RECORD_SCREEN_SEEKABLE_BLOB_DATA_EVENT, { seekableBlob: seekableBlob, blob: blob, chunkLists: chunkLists })

      if (consolelog || filename) saveAs(seekableBlob, _filename)
    })

    WindowQueryString.registerBeforeUnload(function(e) {
      destroy()
    })

    WindowQueryString.registerVisibilityChange(function(e, isHidden) {
      if (!needCheckVisibilityChange || (recordScreenInstance && recordScreenInstance.isRecording)) return

      if (isHidden !== false) return

      start()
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
    var result = recordScreenInstance.stop()

    if (result) dealButtonStatus('stop')
  }

  function destroy() {
    recordScreenInstance.destroy()

    dealButtonStatus()
  }

  function dealButtonStatus(action) {
    action = action || 'stop'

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
    } else {
      $startRecord.removeClass('hidden').removeAttr('disabled')
      $pauseRecord.addClass('hidden').attr('disabled', 'disabled')
      $resumeRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopRecord.addClass('hidden').attr('disabled', 'disabled')
      $stopShare.addClass('hidden').attr('disabled', 'disabled')
    }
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
    var data = lodash.merge({ filename: filename }, uploadData)

    data[fileField] = file

    return request({
      method: 'POST',
      url: uploadUrl,
      headers: {
        contentType: 'file'
      },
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
