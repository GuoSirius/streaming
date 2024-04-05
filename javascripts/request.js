$(function() {
  var qs = Vendors.qs
  var lodash = Vendors.lodash

  var HOST = '10.74.1.18:8081'
  var BASE_URL = '//' + HOST // + '/prod-api'
  var SRS_BASE_URL = '//10.74.1.18:1985/api/v1'

  var requestInstance = null

  // 请求
  function request(config) {
    var _request = initializeRequest()

    return _request(config)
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

    requestInstance.interceptors.response.use(
      function(response) {
        var data = response.data || response.request.responseText

        try {
          data = JSON.parse(data)
        } catch (error) {
          // TODO JSON 解析异常
        }

        !code || +code === 0 || /^2\d{2}$/.test(code)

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
        return Promise.reject(error)
      }
    )

    return requestInstance
  }

  window.request = request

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
