$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var getFilePath = DSW_CONSTANT.getFilePath
  var forceSecureLink = DSW_CONSTANT.forceSecureLink

  var TRIM_PATH_REGEXP = /\/(device|demo)\/$/i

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

  var needFaceAllTrait = queryString.needFaceAllTrait != null && !FALSITY_REGEXP.test(queryString.needFaceAllTrait)

  var useTinyModel = !FALSITY_REGEXP.test(queryString.useTinyModel)
  var needFaceLandmark = !FALSITY_REGEXP.test(queryString.needFaceLandmark)
  var needDetectAllFace = !FALSITY_REGEXP.test(queryString.needDetectAllFace)

  var needAgeEstimation = queryString.needAgeEstimation == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needAgeEstimation)
  var needFaceDescriptor = queryString.needFaceDescriptor == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needFaceDescriptor)
  var needFaceExpression = queryString.needFaceExpression == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needFaceExpression)
  var needGenderRecognition = queryString.needGenderRecognition == null ? needFaceAllTrait : !FALSITY_REGEXP.test(queryString.needGenderRecognition)

  if (platform.name === IE_NAME) {
    window.startFaceTrack = lodash.noop
    window.stopFaceTrack = lodash.noop

    return
  }
})
