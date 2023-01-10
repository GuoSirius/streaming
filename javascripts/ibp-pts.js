$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = parse(location.search.slice(1))

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  // device3--38 2022-08-25T16:41:28+08:00 2022-08-25T16:42:09+08:00
  startDatetime = dayjs(startDatetime) // 2022-08-25T16:41:54+08:00
  endDatetime = dayjs(endDatetime) // 2022-08-25T16:42:19+08:00

  var deltaDatetime = endDatetime.diff(startDatetime, 'second') || 0
  var totalDuration = formatDuration(deltaDatetime, 'second')

  var isValidDatetime = startDatetime.isValid() && endDatetime.isValid()
  var begintime = isValidDatetime ? startDatetime.format() : '' // 必须 ISO8601 格式
  var endtime = isValidDatetime ? endDatetime.format() : '' // 必须 ISO8601 格式

  var elapsedTotalDuration = 0
  var elapsedNormalDuration = 0
  var elapsedDraggedDuration = 0

  var pausedCurrentTime = 0
  var elapsedPausedDuration = 0

  var previousCurrentTime = 0
  var previousTotalDuration = 0

  // 开始 计时
  function startTiming() {}

  // 暂停 计时
  function pauseTiming() {}

  // 停止 计时
  function stopTiming() {}

  // 获取 已消逝的 时长
  function getElapsedDuration() {
    return {
      elapsedTotalDuration: elapsedTotalDuration,
      elapsedNormalDuration: elapsedNormalDuration,
      elapsedDraggedDuration: elapsedDraggedDuration,
      pausedCurrentTime: pausedCurrentTime,
      elapsedPausedDuration: elapsedPausedDuration,
      previousCurrentTime: previousCurrentTime,
      previousTotalDuration: previousTotalDuration
    }
  }

  // 重置 已消逝的 时长
  function resetElapsedDuration(video) {
    elapsedTotalDuration = 0
    elapsedNormalDuration = 0
    elapsedDraggedDuration = 0

    pausedCurrentTime = 0
    elapsedPausedDuration = 0

    previousCurrentTime = 0
    previousTotalDuration = 0

    updateElapsedNormalDuration(video)
  }

  // 更新 已消逝的 时长
  function updateElapsedDuration(video, elapsedVideoDuration) {
    var elapsedDuration = updateElapsedTotalDuration(elapsedVideoDuration, video)

    updateElapsedDraggedDuration(video)

    return elapsedDuration
  }

  // 更新 已消逝的 总播放时长
  function updateElapsedTotalDuration(elapsedVideoDuration, video) {
    var $elapsedVideoDuration = $(elapsedVideoDuration)

    var isVideo = $elapsedVideoDuration.is('video')

    var currentTime = 0

    if (isVideo) {
      updateElapsedPausedDuration(elapsedVideoDuration)

      currentTime = +$elapsedVideoDuration.prop('currentTime') || 0
      elapsedTotalDuration = elapsedDraggedDuration + currentTime - elapsedPausedDuration

      updateElapsedNormalDuration(elapsedVideoDuration)
    } else {
      elapsedTotalDuration = +elapsedVideoDuration || elapsedTotalDuration
      updateElapsedDraggedDuration(video)
    }

    return elapsedTotalDuration
  }

  // 更新 已消逝的 正常播放时长
  function updateElapsedNormalDuration(video, needUpdate) {
    var $video = $(video)

    if (!$video.is('video')) return false

    if (needUpdate === false) return null

    var currentTime = +$video.prop('currentTime') || 0

    elapsedNormalDuration = currentTime

    return true
  }

  // 更新 已消逝的 暂停时长
  function updateElapsedPausedDuration(video, needUpdate) {
    var $video = $(video)

    if (!$video.is('video')) return false

    if (needUpdate === false) {
      pausedCurrentTime = +$video.prop('currentTime') || 0

      return null
    }

    if (!pausedCurrentTime) return null

    var currentTime = +$video.prop('currentTime') || 0

    elapsedPausedDuration = elapsedPausedDuration + currentTime - pausedCurrentTime

    pausedCurrentTime = 0
    elapsedPausedDuration = Math.max(0, elapsedPausedDuration)

    return true
  }

  // 更新 已消逝的 拖动时长
  function updateElapsedDraggedDuration(video) {
    updateElapsedNormalDuration(video)

    elapsedDraggedDuration = elapsedTotalDuration - elapsedNormalDuration + elapsedPausedDuration

    return elapsedDraggedDuration
  }

  window.getElapsedDuration = getElapsedDuration
  window.resetElapsedDuration = resetElapsedDuration
  window.updateElapsedDuration = updateElapsedDuration
  window.updateElapsedTotalDuration = updateElapsedTotalDuration
  window.updateElapsedNormalDuration = updateElapsedNormalDuration
  window.updateElapsedPausedDuration = updateElapsedPausedDuration
  window.updateElapsedDraggedDuration = updateElapsedDraggedDuration
})
