// importScripts()

let method = ''
let startDatetime = void 0

self.onmessage = function(messageEvent) {
  const data = messageEvent.data || {}

  method = data.method || method
  startDatetime = data.startDatetime || startDatetime || void 0

  const count = data.count
  const continueCount = data.continueCount

  const needCancel = data.needCancel

  console.log('I am from the worker', data)

  if (method === 'DCBS') getDualColouredBallSequence()
  else if (method === 'DCBS_LISTS') getDualColouredBallSequenceLists(count)
  else {
    if (highWinRateDualColouredBallSequenceListPromise) {
      if (needCancel) highWinRateDualColouredBallSequenceListPromise.cancelAbort()
      else highWinRateDualColouredBallSequenceListPromise.updateStartDatetime()

      return
    } else if (needCancel) return

    if (method === 'HWR_DCBS') getHighWinRateDualColouredBallSequence(count, continueCount)
    else if (method === 'HWRER_DCBS') getHigherWinRateDualColouredBallSequence(count, continueCount)
  }
}

// let count = 0

// setInterval(function(e) {
//   console.log('I am from the worker', ++count)
// }, 1000)

function getDualColouredBallSequence() {
  var blueCodeLists = []

  var blueCode = 0

  do {
    blueCode = Math.floor(Math.random() * 33) + 1

    if (blueCodeLists.includes(blueCode)) continue

    blueCodeLists.push(blueCode)

    if (blueCodeLists.length >= 6) {
      blueCodeLists = blueCodeLists.slice(-6)

      break
    }
  } while(1)

  blueCodeLists = blueCodeLists
    .sort(function(a, b) {
      return a - b
    })
    .map(function(item) {
      if (item < 10) return '0' + item

      return item.toString()
    })

  var redCode = Math.floor(Math.random() * 16) + 1

  if (redCode < 10) redCode = '0' + redCode
  else redCode = redCode.toString()

  var dualColouredBallSequence = `${blueCodeLists.join(' ')} @ ${redCode}`

  self.postMessage({ method: 'DCBS', dualColouredBallSequence })

  return dualColouredBallSequence
}

function getDualColouredBallSequenceLists(count) {
  count = Math.max(1, Number.parseInt(count, 10) || 10)

  var dualColouredBallSequence = ''
  var dualColouredBallSequenceLists = []

  while(count--) {
    dualColouredBallSequence = getDualColouredBallSequence()

    dualColouredBallSequenceLists.push(dualColouredBallSequence)
  }

  self.postMessage({ method, dualColouredBallSequence, dualColouredBallSequenceLists })

  return dualColouredBallSequenceLists
}

var highWinRateDualColouredBallSequenceListPromise = null

var DEFAULT_TIMEOUT_INTERVAL = 300

function getHighWinRateDualColouredBallSequence(count, continueCount) {
  if (highWinRateDualColouredBallSequenceListPromise) return highWinRateDualColouredBallSequenceListPromise

  if (typeof count === 'boolean') {
    continueCount = count
    count = void 0
  }

  count = Math.max(1, Number.parseInt(count, 10) || 0)

  if (typeof continueCount !== 'boolean') continueCount = Math.max(1, Number.parseInt(continueCount, 10) || 0)

  function handler(delayTime) {
    delayTime = Math.max(0, Number.parseInt(delayTime, 10) || 0)

    var dualColouredBallSequenceLists = []
    var dualColouredBallSequenceMap = {
      totalCount: 0,
      repeatCount: 0,
      repeatKeyCount: 0,
      startDatetime: startDatetime
    }

    var dualColouredBallSequenceMapKeyCount = Object.keys(dualColouredBallSequenceMap).length

    var dualColouredBallSequence = ''

    var cancelAbort = null

    var promise = new Promise(function(resolve, reject) {
      cancelAbort = function() {
        reject(new Error(`执行已被取消: ${dualColouredBallSequence}`))
      }

      self.postMessage({ method, dualColouredBallSequence, dualColouredBallSequenceMap })

      setTimeout(handler, delayTime)

      function handler() {
        var _count = 0

        do {
          dualColouredBallSequence = getDualColouredBallSequence()

          if (dualColouredBallSequenceLists.includes(dualColouredBallSequence)) {
            _count = dualColouredBallSequenceMap[dualColouredBallSequence]

            if (_count) _count++
            else _count = 1

            dualColouredBallSequenceMap[dualColouredBallSequence] = _count

            dualColouredBallSequenceMap.totalCount = dualColouredBallSequenceLists.length
            dualColouredBallSequenceMap.repeatCount++
            dualColouredBallSequenceMap.repeatKeyCount = Object.keys(dualColouredBallSequenceMap).length - dualColouredBallSequenceMapKeyCount

            dualColouredBallSequenceMap.startDatetime = startDatetime || dualColouredBallSequenceMap.startDatetime || void 0

            self.postMessage({ method, dualColouredBallSequence, dualColouredBallSequenceMap })

            if (_count >= count) {
              resolve(dualColouredBallSequence)

              break
            }
          }

          dualColouredBallSequenceLists.push(dualColouredBallSequence)
        } while(1)
      }
    })

    promise = promise
      .then(function(result) {
        var dualColouredBallSequenceListLength = dualColouredBallSequenceLists.length

        var totalCount = dualColouredBallSequenceListLength + 1
        totalCount = totalCount.toString().padStart(6, ' ')

        var winPercentage = Math.round(count / dualColouredBallSequenceListLength * 10e5) / 100
        winPercentage = winPercentage.toFixed(2) // .padStart(6, ' ')

        self.postMessage({
          method,
          startDatetime,
          needContinue: continueCount === true || continueCount > 1,
          dualColouredBallSequence,
          count,
          totalCount,
          winPercentage,
          dualColouredBallSequenceListLength
        })

        if (continueCount === true) return handler(DEFAULT_TIMEOUT_INTERVAL)
        else if (continueCount === false) return dualColouredBallSequence

        if (--continueCount) return handler(DEFAULT_TIMEOUT_INTERVAL)

        return dualColouredBallSequence
      })
      .catch(function(error) {
        self.postMessage({ method, dualColouredBallSequence, error })

        return Promise.reject(error)
      })

    if (!highWinRateDualColouredBallSequenceListPromise) {
      highWinRateDualColouredBallSequenceListPromise = promise.finally(function() {
        highWinRateDualColouredBallSequenceListPromise = null
      })
    }

    highWinRateDualColouredBallSequenceListPromise.cancelAbort = cancelAbort

    highWinRateDualColouredBallSequenceListPromise.updateStartDatetime = function() {
      dualColouredBallSequenceMap.startDatetime = startDatetime

      self.postMessage({ method, dualColouredBallSequenceMap })
    }

    return promise
  }

  return handler()
}

function getHigherWinRateDualColouredBallSequence(count, continueCount) {
  if (typeof count === 'boolean') {
    continueCount = count
    count = void 0
  }

  count = Math.max(1, Number.parseInt(count, 10) || 3)

  return getHighWinRateDualColouredBallSequence(count, continueCount)
}
