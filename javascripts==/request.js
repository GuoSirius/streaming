$(function() {
  var qs = Vendors.qs
  var lodash = Vendors.lodash

  var isCancel = axios.isCancel
  var CancelToken = axios.CancelToken // 此 API 从 v0.22.0 开始已被弃用，不应在新项目中使用

  var HOST = '10.74.1.18:8081'
  var BASE_URL = '//' + HOST // + '/prod-api'
  var SRS_BASE_URL = '//10.74.1.18:1985/api/v1'

  var SIGNAL_KEY = 'signal'
  var CANCEL_TOKEN_KEY = 'cancelToken'

  var CANCEL_TOKEN_MAP = {}
  var CANCELABLE_REQUEST_MAP = {}

  var USE_INTERCEPTOR = true
  var USE_ABORT_CONTROLLER = null

  var requestInstance = null

  // 请求
  function request(config, useAbortController) {
    var _request = initializeRequest()

    if (USE_INTERCEPTOR === true) return _request(config)

    var uniqueIdentifier = getUniqueIdentifier(config)

    if (uniqueIdentifier === null) return _request(config)

    var cancelableRequest = lodash.get(CANCELABLE_REQUEST_MAP, uniqueIdentifier)

    if (lodash.isFunction(cancelableRequest)) return cancelableRequest(config)

    cancelableRequest = cancelableRequestFactory(config, useAbortController)

    lodash.set(CANCELABLE_REQUEST_MAP, uniqueIdentifier, cancelableRequest)

    return cancelableRequest(config)
  }

  // 可取消的 请求工厂
  function cancelableRequestFactory(options, useAbortController) {
    var abort = null

    if (options === null || lodash.isBoolean(options)) {
      useAbortController = options
      options = void 0
    }

    function cancelableRequest(config) {
      var _request = initializeRequest()

      config = lodash.merge({}, options, config)

      if (USE_INTERCEPTOR === true) return _request(config)

      var uniqueIdentifier = getUniqueIdentifier(config)

      if (lodash.isFunction(abort)) {
        abort(uniqueIdentifier)

        abort = null
      }

      if (!hasCancelToken(config)) {
        var _useAbortController = lodash.get(config, 'useAbortController', useAbortController)

        if (!lodash.isBoolean(_useAbortController) && _useAbortController !== void 0) _useAbortController = null

        var cancelTokenSource = getCancelTokenSource(_useAbortController)

        var cancelTokenKey = cancelTokenSource.cancelTokenKey

        abort = cancelTokenSource.abort

        config[cancelTokenKey] = cancelTokenSource.signal
      }

      return _request(config)
        .then(function(result) {
          abort = null

          return result
        })
        .catch(function(error) {
          var isCanceled = checkCanceled(error)

          if (!isCanceled) abort = null

          return Promise.reject(error)
        })
    }

    return cancelableRequest
  }

  // 初始化 请求
  function initializeRequest() {
    if (requestInstance) return requestInstance

    requestInstance = axios.create({
      // baseURL: BASE_URL,
      timeout: 0, // 10000
      // withCredentials: false
      paramsSerializer: function(params) {
        params = params || {}
        params._cache = Math.random()

        return qs.stringify(params)
      },
      transformRequest: [
        function(data, headers) {
          var contentType = headers.contentType

          delete headers.contentType

          if (lodash.isString(data)) return data

          if (data instanceof FormData || data instanceof ArrayBuffer) return data

          if (contentType === 'json') return JSON.stringify(data)
          else if (contentType === 'file') {
            var formData = new FormData()

            lodash.forEach(data, function(item, key) {
              if (item instanceof FileList || lodash.isArray(item)) {
                lodash.forEach(item, function(v) {
                  formData.append(key, v)
                })
              } else formData.append(key, item)
            })

            return formData
          }

          var qsArrayFormat = null

          if (data) {
            qsArrayFormat = data.qsArrayFormat
            delete data.qsArrayFormat
          }

          // comma: a=m,n repeat: a=m&a=n brackets: a[]=m&a[]=n indices: a[0]=m&a[1]=n
          var arrayFormat = 'indices'

          if (qsArrayFormat === true) arrayFormat = 'repeat'
          else if (qsArrayFormat === false) arrayFormat = 'brackets'
          else if (qsArrayFormat && lodash.isString(qsArrayFormat)) arrayFormat = qsArrayFormat

          return qs.stringify(data, { arrayFormat: arrayFormat })
        }
      ]
    })

    requestInstance.interceptors.request.use(
      function(config) {
        // console.log('config', config)

        if (USE_INTERCEPTOR === true) {
          var uniqueIdentifier = getUniqueIdentifier(config)

          if (uniqueIdentifier !== null) {
            var abort = CANCEL_TOKEN_MAP[uniqueIdentifier]

            if (lodash.isFunction(abort)) {
              delete CANCEL_TOKEN_MAP[uniqueIdentifier]

              abort(uniqueIdentifier)
            }

            if (!hasCancelToken(config)) {
              var useAbortController = lodash.get(config, 'useAbortController')

              if (!lodash.isBoolean(useAbortController) && useAbortController !== void 0) useAbortController = null

              var cancelTokenSource = getCancelTokenSource(useAbortController)

              var cancelTokenKey = cancelTokenSource.cancelTokenKey

              abort = cancelTokenSource.abort

              config[cancelTokenKey] = cancelTokenSource.signal

              CANCEL_TOKEN_MAP[uniqueIdentifier] = abort
            }
          }
        }

        return config
      },
      function(error) {
        console.log('request error=========', error)

        return Promise.reject(error)
      }
    )

    requestInstance.interceptors.response.use(
      function(response) {
        // 2xx 范围内的状态码都会触发该函数
        // console.log('response', response)

        var data = response.data || response.request.responseText
        var config = response.config

        if (USE_INTERCEPTOR === true) {
          var uniqueIdentifier = getUniqueIdentifier(config)

          delete CANCEL_TOKEN_MAP[uniqueIdentifier]
        }

        try {
          data = JSON.parse(data)
        } catch (error) {
          // TODO JSON 解析异常
        }

        try {
          var code = data.code
          var message = data.msg || data.message

          data.message = message

          if (!(!code || +code === 0 || /^2\d{2}$/.test(code))) {
            return Promise.reject(data)
          }
        } catch (error) {
          // TODO Blob
        }

        return data
      },
      function(error) {
        // 超出 2xx 范围的状态码都会触发该函数
        // console.log('error', error)

        var config = lodash.get(error, 'config')

        if (USE_INTERCEPTOR === true) {
          var isCanceled = checkCanceled(error)

          if (!isCanceled && lodash.isPlainObject(config)) {
            var uniqueIdentifier = getUniqueIdentifier(config)

            delete CANCEL_TOKEN_MAP[uniqueIdentifier]
          }
        }

        return Promise.reject(error)
      }
    )

    return requestInstance
  }

  // 检测 是否 被取消
  function checkCanceled(error) {
    var isCanceled = isCancel(error)

    lodash.set(error, 'isCanceled', isCanceled)

    return isCanceled
  }

  // 是否 含有 取消令牌
  function hasCancelToken(config) {
    var signal = lodash.get(config, SIGNAL_KEY)
    var cancelToken = lodash.get(config, CANCEL_TOKEN_KEY)

    return checkCancelToken(signal) || checkCancelToken(cancelToken)
  }

  // 检测 是否 为取消令牌
  function checkCancelToken(cancelToken) {
    var isCancelToken = false

    if (lodash.isFunction(CancelToken)) isCancelToken = cancelToken instanceof CancelToken

    if (!isCancelToken && typeof AbortSignal !== 'undefined' && lodash.isFunction(AbortSignal)) {
      isCancelToken = isCancelToken || cancelToken instanceof AbortSignal
    }

    return isCancelToken
  }

  // 获取 唯一标识
  function getUniqueIdentifier(config) {
    var isUniqueRequest = lodash.get(config, 'isUniqueRequest')
    var uniqueIdentifier = lodash.get(config, 'uniqueIdentifier')

    if (isUniqueRequest === false) return null

    var method = lodash.get(config, 'method', '')
    var url = lodash.get(config, 'url', '')

    method = lodash.toUpper(method)

    // uniqueIdentifier = lodash.trim(uniqueIdentifier)
    // uniqueIdentifier = uniqueIdentifier || (method + '@' + url)
    uniqueIdentifier = lodash.trim(uniqueIdentifier) === '' ? (method + '@' + url) : uniqueIdentifier

    return uniqueIdentifier
  }

  // 获取 取消令牌源
  function getCancelTokenSource(useAbortController) {
    useAbortController = useAbortController === void 0 ? USE_ABORT_CONTROLLER : useAbortController

    if (!lodash.isBoolean(useAbortController)) useAbortController = null

    // 非常完美的逻辑！！！
    if (typeof AbortController === 'undefined' || !lodash.isFunction(AbortController)) {
      if (lodash.isFunction(CancelToken)) useAbortController = false
      else useAbortController = void 0
    } else if (!lodash.isFunction(CancelToken)) useAbortController = true
    else if (useAbortController === null) useAbortController = true

    if (useAbortController === void 0) throw new Error('您的环境暂不支持 AbortController 和 CancelToken！！！')

    var token = null
    var cancel = null
    var controller = null
    var cancelTokenKey = ''

    // AbortController AbortSignal<=>CancelToken
    if (useAbortController) {
      controller = new AbortController()

      cancelTokenKey = SIGNAL_KEY

      token = controller.signal
      cancel = controller.abort
      cancel = lodash.bind(cancel, controller)
    } else {
      token = new CancelToken(function(abort) {
        cancel = abort
      })

      cancelTokenKey = CANCEL_TOKEN_KEY

      controller = { token: token, signal: token, cancel: cancel, abort: cancel }
    }

    return {
      token: token,
      signal: token,
      cancelToken: token,
      cancel: cancel,
      abort: cancel,
      controller: controller,
      tokenKey: cancelTokenKey,
      signalKey: cancelTokenKey,
      cancelTokenKey: cancelTokenKey
    }
  }

  // window.CANCEL_TOKEN_MAP = CANCEL_TOKEN_MAP
  // window.CANCELABLE_REQUEST_MAP = CANCELABLE_REQUEST_MAP

  window.request = request
  window.checkCanceled = checkCanceled
  window.hasCancelToken = hasCancelToken
  window.checkCancelToken = checkCancelToken
  window.getUniqueIdentifier = getUniqueIdentifier
  window.getCancelTokenSource = getCancelTokenSource
  window.cancelableRequestFactory = cancelableRequestFactory

  // 获取 历史视频
  function getHistoryMedia(data) {
    var datetimeLists = data.datetimeLists
    var startDatetime = datetimeLists ? datetimeLists[0] : void 0
    var endDatetime = datetimeLists ? datetimeLists[1] : void 0

    return request({
      method: 'POST',
      url: BASE_URL + '/vstream/video/playBack',
      data: {
        videoUrl: data.main,
        startTime: startDatetime,
        endTime: endDatetime
      }
    })
  }

  // 获取 合成视频
  function getSynthesisMedia(data) {
    return request({
      method: 'POST',
      url: BASE_URL + '/vstream/video/playPip',
      data: {
        audioChannel: 0,
        mainVideo: data.main,
        leftVideo: data.leftBottom,
        rightVideo: data.rightBottom
      }
    })
  }

  // 销毁 合成视频
  function destroySynthesisMedia(pipId) {
    return request({
      method: 'POST',
      url: BASE_URL + '/vstream/video/stopPlay',
      data: {
        pipId: pipId
      }
    })
  }

  // 获取 合成视频 列表
  function getSynthesisMediaLists() {
    return request({
      method: 'GET',
      url: BASE_URL + '/vstream/video/listTask',
      params: {}
    })
  }

  // 获取 SRS 流列表
  function getSRSStreamLists() {
    return request({
      method: 'GET',
      url: SRS_BASE_URL + '/streams',
      params: {}
    })
  }

  // 获取 SRS 客户端列表
  function getSRSClientLists(id) {
    var method = void 0

    if (id) {
      id = '/' + id
      method = 'DELETE'
    } else id = ''

    return request({
      method: 'GET',
      url: SRS_BASE_URL + '/clients' + id,
      params: {
        method: method
      }
    })
  }

  window.getHistoryMedia = getHistoryMedia
  window.getSynthesisMedia = getSynthesisMedia
  window.destroySynthesisMedia = destroySynthesisMedia
  window.getSynthesisMediaLists = getSynthesisMediaLists

  window.getSRSStreamLists = getSRSStreamLists
  window.getSRSClientLists = getSRSClientLists
})
