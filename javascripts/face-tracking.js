$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var getFilePath = DSW_CONSTANT.getFilePath

  var queryString = WindowQueryString.getQueryString()

  var objectFit = queryString.objectFit
  var needFaceApi = queryString.needFaceApi
  var needTracking = queryString.needTracking
  var keepLatestFace = queryString.keepLatestFace

  if (objectFit == null || TRUTH_REGEXP.test(objectFit)) objectFit = 'fill'
  else if (FALSITY_REGEXP.test(objectFit)) objectFit = 'cover'
  else if (objectFit === '') objectFit = 'contain'
  else if (objectFit !== 'cover') objectFit = 'fill'

  needFaceApi = TRUTH_REGEXP.test(needFaceApi)
  needTracking = TRUTH_REGEXP.test(needTracking) && !needFaceApi
  keepLatestFace = keepLatestFace != null && !FALSITY_REGEXP.test(keepLatestFace)

  var useVladmandic = !FALSITY_REGEXP.test(useVladmandic)
  var needFaceAllTrait = queryString.needFaceAllTrait != null && !FALSITY_REGEXP.test(queryString.needFaceAllTrait)

  var useTinyModel = !FALSITY_REGEXP.test(queryString.useTinyModel)
  var needFaceLandmark = !FALSITY_REGEXP.test(queryString.needFaceLandmark)
  var needDetectAllFace = !FALSITY_REGEXP.test(queryString.needDetectAllFace)

  var needAgeEstimation = queryString.needAgeEstimation == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needAgeEstimation)
  var needFaceDescriptor = queryString.needFaceDescriptor == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needFaceDescriptor)
  var needFaceExpression = queryString.needFaceExpression == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needFaceExpression)
  var needGenderRecognition = queryString.needGenderRecognition == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needGenderRecognition)

  if (platform.name === IE_NAME || typeof FaceApi === typeof void 0) {
    window.updateFaceTrack = function updateFaceTrack() {
      return false
    }

    window.startFaceTrack = function startFaceTrack(options) {
      console.log('prepareToStopFaceTrack')
      stopFaceTrack()

      var input = null

      options = $(options).get(0)

      if (canTrack(options)) {
        input = options
        options = {}
      } else if (options) {
        input = options.input
        delete options.input
      }

      if (!createCanvas(input)) return Promise.reject(new Error('无效输入'))

      console.log('startFaceTrack')

      return Promise.resolve()
    }

    window.stopFaceTrack = function stopFaceTrack() {
      console.log('stopFaceTrack')

      return Promise.resolve()
    }

    return
  }

  var filePath = getFilePath(true)
  var baseModelUrl = 'face-model'

  if (useVladmandic) baseModelUrl += '/vladmandic'

  baseModelUrl = filePath + baseModelUrl

  var faceApiInstance = new FaceApi.FaceApi(baseModelUrl, useVladmandic)
  window.faceApiInstance = faceApiInstance

  var $parent = null
  var parentDom = null

  var $canvas = null
  var $faceVideo = null

  var videoDom = null
  var canvasDom = null
  var canvasContext = null

  faceApiInstance.on(FaceApi.FACE_API_FACE_DETECTION, function(result) {
    // console.log('FACE_API_FACE_DETECTION', result)
    window.detectionResult = result

    result = FaceApi.resizeDetectionBox(result)

    faceApiInstance.extractFaces(result, false).then(function(result) {
      window.extractResult = result

      handshakeModel.then(function(parent) {
        if (!parent || !lodash.isFunction(parent.emit)) return

        parent.emit(DSW_HANDSHAKE_MODEL.FACE_API_FACE_DETECTION_EVENT, result)
      })
    })
  })

  faceApiInstance.on(FaceApi.TRACKER_FACE_DETECTION, function(result) {
    // console.log('TRACKER_FACE_DETECTION', result.data)
    window.trackingResult = result

    handshakeModel.then(function(parent) {
      if (!parent || !lodash.isFunction(parent.emit)) return

      parent.emit(DSW_HANDSHAKE_MODEL.TRACKER_FACE_DETECTION_EVENT, result)
    })
  })

  function updateFaceTrack(vueApp, refKey = 'null-none', isRecursion) {
    if (lodash.isBoolean(refKey)) {
      isRecursion = refKey
      refKey = 'null-none'
    }

    isRecursion = isRecursion === true

    if (!vueApp) {
      stopFaceTrack()

      return false
    }

    var $refs = vueApp.$refs

    if (!$refs) {
      stopFaceTrack()

      return false
    }

    var videoImageElement = $refs[refKey]

    if (!videoImageElement) {
      if (!isRecursion && lodash.isFunction(vueApp.$nextTick)) {
        vueApp.$nextTick(function() {
          updateFaceTrack(vueApp, refKey, true)
        })
      } else stopFaceTrack()

      return null
    }

    if (videoImageElement) {
      var $videoImageElement = $(videoImageElement)

      if ($videoImageElement.is(':visible')) startFaceTrack(videoImageElement)
      else stopFaceTrack()
    } else stopFaceTrack()

    return true
  }

  function canTrack(element) {
    return element instanceof HTMLVideoElement || element instanceof HTMLImageElement
  }

  function startFaceTrack(options) {
    console.log('prepareToStopFaceTrack')
    stopFaceTrack()

    var input = null

    options = $(options).get(0)

    if (canTrack(options)) {
      input = options
      options = {}
    } else if (options) {
      input = options.input
      delete options.input
    }

    if (!createCanvas(input)) return Promise.reject(new Error('无效输入'))

    options = lodash.merge({
      input: videoDom,
      useTinyModel: useTinyModel,
      needFaceLandmark: needFaceLandmark,
      needDetectAllFace: needDetectAllFace,
      // useTinyFaceDetector: 0.6,
      needAgeEstimation: needAgeEstimation,
      needFaceDescriptor: needFaceDescriptor,
      needFaceExpression: needFaceExpression,
      needGenderRecognition: needGenderRecognition
    }, options)

    console.log('startFaceTrack')
    options.output = options.output instanceof HTMLCanvasElement ? options.output : canvasDom

    if (needFaceApi) {
      faceApiInstance.stopTracking()

      return faceApiInstance.startRecognize(options)
    } else if (needTracking) {
      faceApiInstance.stopRecognize()

      return faceApiInstance.startTracking(options)
    }

    return Promise.resolve()
  }

  function stopFaceTrack() {
    console.log('stopFaceTrack')

    if (parentDom) erdUltraFast.removeAllListeners(parentDom)

    if (!keepLatestFace) destroyCanvas()

    if (needFaceApi) return faceApiInstance.stopRecognize()
    else if (needTracking) return faceApiInstance.stopTracking()
  }

  // 创建 画布
  function createCanvas(faceVideo) {
    destroyCanvas()

    $faceVideo = $(faceVideo)
    videoDom = $faceVideo.get(0)

    if (!canTrack(videoDom)) return false

    $parent = $faceVideo.parent()
    parentDom = $parent.get(0)

    if (!parentDom) return false

    $canvas = $('<canvas></canvas>').css({
      display: 'block',
      width: '100%',
      height: '100%',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      pointerEvents: 'none'
    })

    canvasDom = $canvas.get(0)
    $canvas.addClass('gs-h5stream-recognization-canvas')

    $faceVideo.after($canvas)

    if (needFaceApi || needTracking) {
      setTimeout(function() {
        $faceVideo.css({
          width: '100%',
          height: '100%',
          objectFit: objectFit
        })
      }, 0)
    }

    // erdUltraFast.listenTo(videoDom, function() {
    erdUltraFast.listenTo(parentDom, function() {
      initializeCnavas()
    })

    return true
  }

  // 初始化 画布
  function initializeCnavas() {
    // $faceVideo = $('#' + $faceVideo.attr('id'))

    var width = $faceVideo.width()
    var height = $faceVideo.height()

    canvasDom.width = width
    canvasDom.height = height

    canvasContext = canvasDom.getContext('2d')
  }

  // 销毁 画布
  function destroyCanvas() {
    if (!$canvas) return

    $canvas.remove()
  }

  window.updateFaceTrack = updateFaceTrack
  window.startFaceTrack = startFaceTrack
  window.stopFaceTrack = stopFaceTrack
})
