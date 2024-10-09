$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = WindowQueryString.getQueryString()

  var startDatetime = queryString.startDatetime || ''
  var endDatetime = queryString.endDatetime || ''

  var useIBPPTS = !FALSITY_REGEXP.test(queryString.useIBPPTS)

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

  var ibpPTS = IBPPTS.createIBPPTS()

  var elapsedTotalDuration = 0
  var elapsedNormalDuration = 0
  var elapsedDraggedDuration = 0

  var pausedCurrentTime = 0
  var elapsedPausedDuration = 0

  var speedCurrentTime = 0
  var elapsedSpeedDuration = 0
  var canUpdateElapsedSpeedDuration = true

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
      speedCurrentTime: speedCurrentTime,
      elapsedSpeedDuration: elapsedSpeedDuration,
      canUpdateElapsedSpeedDuration: canUpdateElapsedSpeedDuration,
      previousCurrentTime: previousCurrentTime,
      previousTotalDuration: previousTotalDuration
    }
  }

  // 重置 已消逝的 时长
  function resetElapsedDuration(video, needDelay) {
    if (useIBPPTS) {
      if (video) ibpPTS.vSct = video

      return ibpPTS.resetElapsedDuration(needDelay)
    }

    elapsedTotalDuration = 0
    elapsedNormalDuration = 0
    elapsedDraggedDuration = 0

    pausedCurrentTime = 0
    elapsedPausedDuration = 0

    speedCurrentTime = 0
    elapsedSpeedDuration = 0
    canUpdateElapsedSpeedDuration = true

    previousCurrentTime = 0
    previousTotalDuration = 0

    updateElapsedNormalDuration(video)

    if (needDelay === false) return

    setTimeout(function() {
      resetElapsedDuration(video, false)
    }, 50)
  }

  // 更新 已消逝的 时长
  function updateElapsedDuration(video, elapsedVideoDuration, speed) {
    if (useIBPPTS) {
      if (video) ibpPTS.vSct = video

      return ibpPTS.updateElapsedDuration(elapsedVideoDuration, speed)
    }

    var elapsedDuration = updateElapsedTotalDuration(elapsedVideoDuration, video, speed)

    updateElapsedDraggedDuration(video)

    return elapsedDuration
  }

  // 更新 已消逝的 总播放时长
  function updateElapsedTotalDuration(elapsedVideoDuration, video, speed) {
    if (useIBPPTS) {
      if (elapsedVideoDuration) ibpPTS.vSct = elapsedVideoDuration

      return ibpPTS.updateElapsedTotalDuration(video, speed)
    }

    var $elapsedVideoDuration = $(elapsedVideoDuration)

    var isVideo = $elapsedVideoDuration.is('video')

    var currentTime = 0

    if (isVideo) {
      updateElapsedPausedDuration(elapsedVideoDuration)
      updateElapsedSpeedDuration(elapsedVideoDuration, speed)

      currentTime = +$elapsedVideoDuration.prop('currentTime') || 0
      elapsedTotalDuration = elapsedDraggedDuration + currentTime - elapsedPausedDuration + elapsedSpeedDuration

      updateElapsedNormalDuration(elapsedVideoDuration)
    } else {
      elapsedVideoDuration = +elapsedVideoDuration

      if (!Number.isNaN(elapsedVideoDuration)) elapsedTotalDuration = elapsedVideoDuration

      updateElapsedDraggedDuration(video)
    }

    return elapsedTotalDuration
  }

  // 更新 已消逝的 倍速时长
  function updateElapsedSpeedDuration(video, speed, needUpdate) {
    if (useIBPPTS) {
      if (video) ibpPTS.vSct = video

      return ibpPTS.updateElapsedSpeedDuration(speed, needUpdate)
    }

    var $video = $(video)

    speed = +speed || 1
    speed = speed - 1

    if (!$video.is('video')) return false

    if (needUpdate === false) {
      // speedCurrentTime = +$video.prop('currentTime') || 0
      canUpdateElapsedSpeedDuration = null

      // return null
    }

    if (canUpdateElapsedSpeedDuration === false) {
      speedCurrentTime = +$video.prop('currentTime') || 0
      canUpdateElapsedSpeedDuration = true

      return null
    }

    var currentTime = +$video.prop('currentTime') || 0

    elapsedSpeedDuration = elapsedSpeedDuration + (currentTime - speedCurrentTime) * speed

    speedCurrentTime = currentTime
    canUpdateElapsedSpeedDuration = !!canUpdateElapsedSpeedDuration

    return true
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
    if (useIBPPTS) {
      if (video) ibpPTS.vSct = video

      return ibpPTS.updateElapsedPausedDuration(needUpdate)
    }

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

    elapsedDraggedDuration = elapsedTotalDuration - elapsedNormalDuration + elapsedPausedDuration - elapsedSpeedDuration

    return elapsedDraggedDuration
  }

  window.getElapsedDuration = getElapsedDuration
  window.resetElapsedDuration = resetElapsedDuration // 初始化播放时调用
  window.updateElapsedDuration = updateElapsedDuration // 拖动、突变时调用
  window.updateElapsedTotalDuration = updateElapsedTotalDuration // timeupdate 事件调用
  window.updateElapsedSpeedDuration = updateElapsedSpeedDuration // waiting、play、pause 事件调用
  window.updateElapsedNormalDuration = updateElapsedNormalDuration
  window.updateElapsedPausedDuration = updateElapsedPausedDuration // waiting、play、pause 事件调用
  window.updateElapsedDraggedDuration = updateElapsedDraggedDuration
})
