$(function() {
  var dayjs = typeof Vendors !== 'undefined' ? Vendors.dayjs : null

  dayjs = noConflictForDayjs()

  window.dayjs = dayjs

  if (typeof Vendors !== 'undefined') Vendors.dayjs = dayjs

  var NONE_REGEXP = /^\s*(?:null|undefined)\s*$/i
  var TRUTH_REGEXP = /^\s*(?:on|yes|true|1)\s*$/i
  var FALSITY_REGEXP = /^\s*(?:off|no|false|0)\s*$/i

  var TRIM_SUB_PATH_REGEXP = /\/(device|demo|advanced)\/$/i

  var IS_SECURE_LINK = /^https:$/i.test(location.protocol) || /^(localhost|127\.0\.0\.1)$/i.test(location.hostname)
  var IS_ELECTRON_APPLICATION = !!(window.electronAPI || window.electronMainBridge)

  var queryString = WindowQueryString.getQueryString()

  var themeName = queryString.themeName || ''

  var needConsoleBan =
    !IS_ELECTRON_APPLICATION &&
    !FALSITY_REGEXP.test(queryString.needConsoleBan) &&
    !/^(localhost|127\.0\.0\.1|192.168.(1|66).\d{1,3}|10\.74\.127\.(125|126|127|128))$/i.test(location.hostname)

  var DSW_CONSTANT = {
    IE_NAME: 'IE',
    NAMESPACE: 'device-streaming',
    IS_SECURE_LINK: IS_SECURE_LINK,
    TRIM_SUB_PATH_REGEXP: TRIM_SUB_PATH_REGEXP,
    IS_ELECTRON_APPLICATION: IS_ELECTRON_APPLICATION,
    ZLM_WVP_BASE_URL: '//10.74.1.17:18080',
    ZLM_WVP_API_PREFIX: '/api',
    SRS_VHOST_PLACEHOLDER: '...vhost...',
    h5streamIP: '10.74.3.9',
    h5streamPort: '8080',
    h5streamToken: '39ff--40',
    h5streamSession: 'c42ede75-612b-4bf8-b0a2-be89f6cead2e',
    // h5streamSession: 'd4294c82-edd1-4943-ba9a-cc15b30fc997',
    // h5streamSession: 'c1782caf-b670-42d8-ba90-2244d0b0ee83',
    h5streamRootpath: '/',
    h5streamProfile: 'main', // main sub
    h5streamHlsver: 'v1', // v1 is for ts, v2 is for fmp4
    h5streamCheck: 'true', // enable/disable check stream and reconnect, default is true, only valid for WS
    h5streamRtcengine: 'v1', // v1 only support H264/VP9, v2 support H264/H265/AV1/VP9
    h5streamBuffersize: '300', // jitter buffer, unit is ms, only for WS2, default is 300.
    h5streamH264cpumode: 'false', // if h264cpumode is true, h264 will force use CPU. only for WS2, default is false
    ISO8601_DATETIME_FORMAT: 'YYYY-MM-DDTHH:mm:ssZ',
    NONE_REGEXP: NONE_REGEXP,
    TRUTH_REGEXP: TRUTH_REGEXP,
    FALSITY_REGEXP: FALSITY_REGEXP,
    NUMBER_REGEXP: /^\s*\d+(\.\d+)?\s*$/,
    INTEGER_REGEXP: /^\s*\d+\s*$/,
    TRIM_DATETIME_REGEXP: /^\D*|\s*[+z].*$/gi,
    changeTheme: changeTheme,
    getFinancialWorker: getFinancialWorker,
    getDualColouredBallSequence: getDualColouredBallSequence,
    getDualColouredBallSequenceLists: getDualColouredBallSequenceLists,
    getHighWinRateDualColouredBallSequence: getHighWinRateDualColouredBallSequence,
    getHigherWinRateDualColouredBallSequence: getHigherWinRateDualColouredBallSequence,
    getWindowSize: function() {
      var width = window.innerWidth || document.documentElement.clientWidth
      var height = window.innerHeight || document.documentElement.clientHeight

      return { width: width, height: height }
    },
    getFilePath: function(path, needRootPath) {
      if (typeof path === 'boolean') {
        needRootPath = path
        path = void 0
      }

      needRootPath = needRootPath === true

      var origin = location.origin
      var pathname = location.pathname

      path = path || ''
      path = String(path)
      path = path.replace(/^[/\s]+|\s+$/gi, '')

      pathname = pathname.replace(/\/[^/]*$/i, '/')

      var filePath = origin + pathname

      if (needRootPath) filePath = filePath.replace(TRIM_SUB_PATH_REGEXP, '/')

      filePath = filePath + path

      return filePath
    },
    forceSecureLink: function(needCheckElectron) {
      needCheckElectron = needCheckElectron !== false

      if (IS_SECURE_LINK || (needCheckElectron && IS_ELECTRON_APPLICATION)) return false

      location.href = location.href.replace(/^\s*[^:]+/i, 'https')

      return true
    },
    formatDuration: function(deltaDatetime, unit) {
      deltaDatetime = deltaDatetime == null ? 0 : deltaDatetime

      var duration = dayjs.duration(deltaDatetime, 'second')

      var hour = duration.get('hour')
      var day = duration.get('day')
      var month = duration.get('month')
      var year = duration.get('year')

      var hours = hour + 24 * day + 24 * 30 * month + 24 * 365 * year || ''

      if (hours) {
        if (hours > 0 && hours < 10) hours = '0' + hours

        hours += ':'
      }

      var durationString = hours + duration.format('mm:ss')

      if (durationString === 'NaN:NaN') durationString = '00:00'

      return durationString
    },
    calculateDuration: function(durationString) {
      durationString = String(durationString)

      var aryIndex = 0
      var aryLists = [1, 60, 60 * 60]

      return durationString
        .split(':')
        .reverse()
        .reduce(function(accumulator, item, index) {
          var ary = aryLists[aryIndex++] || 0

          return accumulator + ((item * ary) || 0)
        }, 0)
    }
  }

  var DEFAULT_VIEWERJS_OPTIONS = {
    filter: filter,
    backdrop: true,
    button: true,
    navbar: true,
    title: true,
    toolbar: true,
    fullscreen: true,
    inline: false,
    keyboard: true,
    loading: true,
    loop: true,
    movable: true,
    rotatable: true,
    scalable: true,
    zoomable: true,
    zoomOnTouch: true,
    zoomOnWheel: true,
    slideOnTouch: true,
    toggleOnDblclick: true,
    tooltip: true,
    transition: true,
    interval: 3000,
    zIndex: 20240408,
    zIndexInline: 20240408
  }

  var YES_OR_NO_LISTS = [
    { label: '默认', value: '' },
    { label: '是', value: 'yes' },
    { label: '否', value: 'no' }
  ]

  var ONLINE_STATUS_LISTS = [
    { label: '全部', value: '' },
    { label: '在线', value: 'true' },
    { label: '离线', value: 'false' }
  ]

  function filter(image) {
    var gsViewersIgnored = image.getAttribute('gs-viewers-ignored')

    return gsViewersIgnored == null || FALSITY_REGEXP.test(gsViewersIgnored)
  }

  if (needConsoleBan) {
    ConsoleBan.init({
      clear: true,
      debug: true,
      bfcache: true,
      debugTime: 50,
      write: void 0, // string | Element
      callback: void 0,
      redirect: 'https://www.baidu.com'
    })
  }

  $(document)
    .on('contextmenu', function(e) {
      e.preventDefault()

      console.log('Built on 2025-05-12 18:00:00')
    })
    .on('dblclick', function(e) {
      var altKey = e.altKey
      var ctrlKey = e.ctrlKey
      var shiftKey = e.shiftKey

      if (!altKey || !ctrlKey || !shiftKey) return

      e.preventDefault()

      changeTheme(true)
    })

  function changeTheme(theme) {
    if (theme == null) {
      if (themeName) theme = themeName
      else return changeTheme(false)
    } else if (theme === true) {
      theme = storage.get('theme-name', '')

      if (theme === 'dark') theme = ''
      else theme = 'dark'
    } else if (theme === false) theme = storage.get('theme-name', '')

    if (theme) {
      if (theme !== 'dark') theme = 'dark'
    } else theme = ''

    storage.set('theme-name', theme)

    $('html').attr('data-theme', theme)

    return theme
  }

  setTimeout(function(e) {
    changeTheme()

    try {
      getFinancialWorker()
    } catch(error) {
      console.log(error)
    }
  }, 0)

  var DUAL_COLOURED_BALL_SEQUENCE_LIST_KEY = 'dual-coloured-ball-sequence-lists'
  var DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY = 'dual-coloured-ball-sequence-latest-lists'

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

    try {
      var dualColouredBallSequenceLatestLists = storage.get(DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY) || []

      dualColouredBallSequenceLatestLists.push(`${dualColouredBallSequence} # ${dayjs().format('YYYY-MM-DD HH:mm:ss.SSS')}`)

      dualColouredBallSequenceLatestLists = dualColouredBallSequenceLatestLists.slice(-10)

      storage.set(DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY, dualColouredBallSequenceLatestLists)
    } catch(error) {
      console.log(error)
    }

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

    try {
      storage.set(DUAL_COLOURED_BALL_SEQUENCE_LIST_KEY, dualColouredBallSequenceLists)
    } catch(error) {
      console.log(error)
    }

    return dualColouredBallSequenceLists
  }

  var highWinRateDualColouredBallSequenceListPromise = null

  var HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_MAP_KEY = 'high-win-rate-dual-coloured-ball-sequence-latest-map'
  var HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY = 'high-win-rate-dual-coloured-ball-sequence-latest-lists'

  function getHighWinRateDualColouredBallSequence(count, continueCount) {
    if (highWinRateDualColouredBallSequenceListPromise) return highWinRateDualColouredBallSequenceListPromise

    if (typeof count === 'boolean') {
      continueCount = count
      count = void 0
    }

    count = Math.max(1, Number.parseInt(count, 10) || 0)

    if (typeof continueCount !== 'boolean') continueCount = Math.max(1, Number.parseInt(continueCount, 10) || 0)

    function handler() {
      var dayjsInstance = dayjs()

      var dualColouredBallSequenceLists = []
      var dualColouredBallSequenceMap = {
        totalCount: 0,
        repeatCount: 0,
        repeatKeyCount: 0,
        startDatetime: dayjsInstance.format()
      }

      var dualColouredBallSequenceMapKeyCount = Object.keys(dualColouredBallSequenceMap).length

      var dualColouredBallSequence = ''

      var cancelAbort = null

      var promise = new Promise(function(resolve, reject) {
        cancelAbort = function() {
          cancelIdleCallback(idleId)
          idleId = 0

          reject(new Error(`执行已被取消: ${dualColouredBallSequence}`))
        }

        try {
          storage.set(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_MAP_KEY, dualColouredBallSequenceMap)
        } catch(error) {
          console.log(error)
        }

        var idleId = requestIdleCallback(handler, { timeout: void 0 })

        function handler(idleDeadline) {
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

              try {
                storage.set(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_MAP_KEY, dualColouredBallSequenceMap)
              } catch(error) {
                console.log(error)
              }

              if (_count >= count) {
                cancelIdleCallback(idleId)
                idleId = 0

                resolve(dualColouredBallSequence)

                break
              }
            }

            dualColouredBallSequenceLists.push(dualColouredBallSequence)
          } while(idleId && !idleDeadline.didTimeout && idleDeadline.timeRemaining() > 0)

          if (idleId) {
            cancelIdleCallback(idleId)

            idleId = requestIdleCallback(handler, { timeout: void 0 })
          }
        }
      })

      promise = promise.then(function(result) {
        try {
          var highWinRateDualColouredBallSequenceLatestLists = storage.get(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY) || []

          var dualColouredBallSequenceListLength = dualColouredBallSequenceLists.length
          var totalCount = dualColouredBallSequenceListLength + 1

          totalCount = totalCount.toString().padStart(6, ' ')

          var current = dayjs()
          var duration = dayjs.duration(current.diff(dayjsInstance)).format('HH:mm:ss')
          var winPercentage = Math.round(count / dualColouredBallSequenceListLength * 10e5) / 100

          winPercentage = winPercentage.toFixed(2) // .padStart(6, ' ')

          highWinRateDualColouredBallSequenceLatestLists.push(`${dualColouredBallSequence} #${count} ${totalCount} ${winPercentage}‰ ${duration} ${current.format()}`)

          highWinRateDualColouredBallSequenceLatestLists = highWinRateDualColouredBallSequenceLatestLists.slice(-10)

          storage.set(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY, highWinRateDualColouredBallSequenceLatestLists)
        } catch(error) {
          console.log(error)
        }

        if (continueCount === true) return handler()
        else if (continueCount === false) return dualColouredBallSequence

        if (--continueCount) return handler()

        return dualColouredBallSequence
      })

      if (!highWinRateDualColouredBallSequenceListPromise) {
        highWinRateDualColouredBallSequenceListPromise = promise.finally(function() {
          highWinRateDualColouredBallSequenceListPromise = null

          FINANCIAL_HWR_DCBS_LISTS.forEach(function(item) {
            delete financialPromiseMap[item + FINANCIAL_PROMISE_KEY]
          })
        })

        FINANCIAL_HWR_DCBS_LISTS.forEach(function(item) {
          if (financialPromiseMap[item + FINANCIAL_PROMISE_KEY]) return

          financialPromiseMap[item + FINANCIAL_PROMISE_KEY] = highWinRateDualColouredBallSequenceListPromise
        })
      }

      highWinRateDualColouredBallSequenceListPromise.cancelAbort = cancelAbort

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

  var financialWorker = null
  var financialPromiseMap = {}

  var FINANCIAL_PROMISE_KEY = '@-_-promise-_-@'
  var FINANCIAL_REJECT_KEY = '@-_-reject-_-@'
  var FINANCIAL_RESOLVE_KEY = '@-_-resolve-_-@'

  var FINANCIAL_DCBS_KEY = 'DCBS'
  var FINANCIAL_DCBS_LIST_KEY = 'DCBS_LISTS'
  var FINANCIAL_HWR_DCBS_KEY = 'HWR_DCBS'
  var FINANCIAL_HWRER_DCBS_KEY = 'HWRER_DCBS'

  var FINANCIAL_HWR_DCBS_LISTS = [FINANCIAL_HWR_DCBS_KEY, FINANCIAL_HWRER_DCBS_KEY]

  function getFinancialWorker() {
    if (financialWorker) return financialWorker

    financialWorker = new Worker(DSW_CONSTANT.getFilePath(true) + 'javascripts/advanced/financial-worker.js?_cache=' + Date.now())

    financialWorker.onerror = function(event) {
      financialWorker = null

      delete window.financialWorker

      delete window.getDualColouredBallSequenceFromWorker
      delete window.getDualColouredBallSequenceListFromWorker
      delete window.getHighWinRateDualColouredBallSequenceFromWorker
      delete window.getHigherWinRateDualColouredBallSequenceFromWorker
    }

    financialWorker.onmessage = function(messageEvent) {
      var data = messageEvent.data || {}

      var error = data.error
      var method = data.method

      var needContinue = data.needContinue
      var startDatetime = data.startDatetime

      var dualColouredBallSequence = data.dualColouredBallSequence
      var dualColouredBallSequenceMap = data.dualColouredBallSequenceMap
      var dualColouredBallSequenceLists = data.dualColouredBallSequenceLists

      var count = data.count
      var totalCount = data.totalCount
      var winPercentage = data.winPercentage
      var dualColouredBallSequenceListLength = data.dualColouredBallSequenceListLength

      try {
        if (method === FINANCIAL_DCBS_KEY) {
          if (financialPromiseMap[method + FINANCIAL_PROMISE_KEY] && typeof financialPromiseMap[method + FINANCIAL_RESOLVE_KEY] === 'function') {
            financialPromiseMap[method + FINANCIAL_RESOLVE_KEY](dualColouredBallSequence)
          }

          var dualColouredBallSequenceLatestLists = storage.get(DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY) || []

          dualColouredBallSequenceLatestLists.push(`${dualColouredBallSequence} # ${dayjs().format('YYYY-MM-DD HH:mm:ss.SSS')}`)

          dualColouredBallSequenceLatestLists = dualColouredBallSequenceLatestLists.slice(-10)

          storage.set(DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY, dualColouredBallSequenceLatestLists)
        } else if (dualColouredBallSequenceMap) {
          storage.set(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_MAP_KEY, dualColouredBallSequenceMap)
        } else if (method === FINANCIAL_DCBS_LIST_KEY) {
          storage.set(DUAL_COLOURED_BALL_SEQUENCE_LIST_KEY, dualColouredBallSequenceLists)
        } else if (error) {
          FINANCIAL_HWR_DCBS_LISTS.forEach(function(item) {
            if (financialPromiseMap[item + FINANCIAL_PROMISE_KEY] && typeof financialPromiseMap[item + FINANCIAL_REJECT_KEY] === 'function') {
              highWinRateDualColouredBallSequenceListPromise = null

              financialPromiseMap[item + FINANCIAL_REJECT_KEY](new Error(`执行已被取消: ${dualColouredBallSequence}`))
            }
          })
        } else if (startDatetime) {
          if (needContinue) {
            if (financialWorker) {
              financialWorker.postMessage({ startDatetime: dayjs().format() })
            }
          } else {
            FINANCIAL_HWR_DCBS_LISTS.forEach(function(item) {
              if (financialPromiseMap[item + FINANCIAL_PROMISE_KEY] && typeof financialPromiseMap[item + FINANCIAL_RESOLVE_KEY] === 'function') {
                highWinRateDualColouredBallSequenceListPromise = null

                financialPromiseMap[item + FINANCIAL_RESOLVE_KEY](dualColouredBallSequence)
              }
            })
          }

          var highWinRateDualColouredBallSequenceLatestLists = storage.get(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY) || []

          var current = dayjs()
          var duration = dayjs.duration(current.diff(dayjs(startDatetime))).format('HH:mm:ss')

          highWinRateDualColouredBallSequenceLatestLists.push(`${dualColouredBallSequence} #${count} ${totalCount} ${winPercentage}‰ ${duration} ${current.format()}`)

          highWinRateDualColouredBallSequenceLatestLists = highWinRateDualColouredBallSequenceLatestLists.slice(-10)

          storage.set(HIGH_WIN_RATE_DUAL_COLOURED_BALL_SEQUENCE_LATEST_LIST_KEY, highWinRateDualColouredBallSequenceLatestLists)
        }
      } catch(error) {
        console.log(error)
      }
    }

    financialWorker.onmessageerror = function(messageEvent) {
      console.log(messageEvent)
    }

    function execute(data, key) {
      if (!financialWorker) return Promise.reject('线程已销毁，请重新创建后再试！！！')

      if (financialPromiseMap[key + FINANCIAL_PROMISE_KEY]) return financialPromiseMap[key + FINANCIAL_PROMISE_KEY]

      var cancelAbort = null

      var promise = new Promise(function(resolve, reject) {
        financialPromiseMap[key + FINANCIAL_REJECT_KEY] = reject
        financialPromiseMap[key + FINANCIAL_RESOLVE_KEY] = resolve

        cancelAbort = function() {
          // reject(new Error(`执行已被取消！！！`))

          financialWorker.postMessage(Object.assign({}, data, { needCancel: true }))
        }

        financialWorker.postMessage(data)
      })

      promise.finally(function() {
        delete financialPromiseMap[key + FINANCIAL_PROMISE_KEY]
        delete financialPromiseMap[key + FINANCIAL_REJECT_KEY]
        delete financialPromiseMap[key + FINANCIAL_RESOLVE_KEY]
      })

      financialPromiseMap[key + FINANCIAL_PROMISE_KEY] = promise

      if (key !== FINANCIAL_DCBS_KEY) {
        promise.cancelAbort = cancelAbort

        if (!highWinRateDualColouredBallSequenceListPromise) {
          highWinRateDualColouredBallSequenceListPromise = promise
        }
      }

      return promise
    }

    financialWorker.getDualColouredBallSequence = function() {
      return execute({ method: FINANCIAL_DCBS_KEY }, FINANCIAL_DCBS_KEY)
    }

    financialWorker.getDualColouredBallSequenceLists = function() {
      return execute({ method: FINANCIAL_DCBS_LIST_KEY, count: count }, FINANCIAL_DCBS_LIST_KEY)
    }

    financialWorker.getHighWinRateDualColouredBallSequence = function(count, continueCount) {
      return execute({
        method: FINANCIAL_HWR_DCBS_KEY,
        count: count,
        continueCount: continueCount,
        startDatetime: dayjs().format()
      }, FINANCIAL_HWR_DCBS_KEY)
    }

    financialWorker.getHigherWinRateDualColouredBallSequence = function(count, continueCount) {
      return execute({
        method: FINANCIAL_HWRER_DCBS_KEY,
        count: count,
        continueCount: continueCount,
        startDatetime: dayjs().format()
      }, FINANCIAL_HWRER_DCBS_KEY)
    }

    window.financialWorker = financialWorker

    window.getDualColouredBallSequenceFromWorker = financialWorker.getDualColouredBallSequence
    window.getDualColouredBallSequenceListFromWorker = financialWorker.getDualColouredBallSequenceLists
    window.getHighWinRateDualColouredBallSequenceFromWorker = financialWorker.getHighWinRateDualColouredBallSequence
    window.getHigherWinRateDualColouredBallSequenceFromWorker = financialWorker.getHigherWinRateDualColouredBallSequence

    return financialWorker
  }

  DSW_CONSTANT.YES_OR_NO_LISTS = YES_OR_NO_LISTS
  DSW_CONSTANT.ONLINE_STATUS_LISTS = ONLINE_STATUS_LISTS

  DSW_CONSTANT.DEFAULT_VIEWERJS_OPTIONS = DEFAULT_VIEWERJS_OPTIONS

  window.DSW_CONSTANT = DSW_CONSTANT
  // [33,32,31,30,29,28,16].reduce((a, b) => a * b, 1) // 127 5918 3360
  // lodash.groupBy(lodash.toPairs(storage.get('high-win-rate-dual-coloured-ball-sequence-latest-map')).map(item => ({ key: item[0], value: item[1] })), 'value')
  window.getFinancialWorker = getFinancialWorker
  window.getDualColouredBallSequence = getDualColouredBallSequence
  window.getDualColouredBallSequenceLists = getDualColouredBallSequenceLists
  window.getHighWinRateDualColouredBallSequence = getHighWinRateDualColouredBallSequence
  window.getHigherWinRateDualColouredBallSequence = getHigherWinRateDualColouredBallSequence
})
