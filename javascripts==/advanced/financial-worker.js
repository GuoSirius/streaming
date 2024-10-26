// importScripts()

let method = ''
let startDatetime = void 0

self.onmessage = function(messageEvent) {
  const data = messageEvent.data || {}

  method = data.method
  startDatetime = data.startDatetime

  const count = data.params
  const needCancel = data.needCancel

  console.log('I am from the worker', data)

  if (method === 'DCBS') getDualColouredBallSequence()
  else {
    if (highWinRateDualColouredBallSequenceListPromise) {
      if (needCancel) highWinRateDualColouredBallSequenceListPromise.cancelAbort()

      return
    } else if (needCancel) return

    if (method === 'HWR_DCBS') getHighWinRateDualColouredBallSequence(count)
    else if (method === 'HWRER_DCBS') getHigherWinRateDualColouredBallSequence(count)
  }
}

let count = 0

setInterval(function(e) {
  console.log('I am from the worker', ++count)
}, 1000)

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

var highWinRateDualColouredBallSequenceListPromise = null

function getHighWinRateDualColouredBallSequence(count) {
  if (highWinRateDualColouredBallSequenceListPromise) return highWinRateDualColouredBallSequenceListPromise

  count = Math.max(1, Number.parseInt(count, 10) || 0)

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

    self.postMessage({ method, dualColouredBallSequenceMap })

    setTimeout(handler, 0)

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

          self.postMessage({ method, dualColouredBallSequenceMap })

          if (_count >= count) {
            resolve(dualColouredBallSequence)

            break
          }
        }

        dualColouredBallSequenceLists.push(dualColouredBallSequence)
      } while(1)
    }
  })

  highWinRateDualColouredBallSequenceListPromise = promise
    .then(function(result) {
      var dualColouredBallSequenceListLength = dualColouredBallSequenceLists.length

      var totalCount = dualColouredBallSequenceListLength + 1
      totalCount = totalCount.toString().padStart(6, ' ')

      var winPercentage = Math.round(count / dualColouredBallSequenceListLength * 10e5) / 100
      winPercentage = winPercentage.toFixed(2) // .padStart(6, ' ')

      self.postMessage({
        method,
        startDatetime,
        dualColouredBallSequence,
        count,
        totalCount,
        winPercentage,
        dualColouredBallSequenceListLength
      })

      return dualColouredBallSequence
    })
    .catch(function(error) {
      self.postMessage({ method, dualColouredBallSequence, error })

      return Promise.reject(error)
    })
    .finally(function() {
      highWinRateDualColouredBallSequenceListPromise = null
    })

  highWinRateDualColouredBallSequenceListPromise.cancelAbort = cancelAbort

  return highWinRateDualColouredBallSequenceListPromise
}

function getHigherWinRateDualColouredBallSequence(count) {
  count = Math.max(1, Number.parseInt(count, 10) || 2)

  return getHighWinRateDualColouredBallSequence(count)
}
