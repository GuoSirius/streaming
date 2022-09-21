$(function() {
  var qs = VideoFlvJS.qs
  var lodash = VideoFlvJS.lodash

  var HOST = '10.74.1.18:8081'
  var BASE_URL = 'http://' + HOST // + '/prod-api'
  var SRS_BASE_URL = 'http://10.74.1.18:1985/api/v1'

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
      baseURL: BASE_URL,
      timeout: 0, // 10000
      // withCredentials: false
      paramsSerializer: function(params) {
        params = params || {}
        params._cache = Math.random()

        return qs.stringify(params)
      },
      transformRequest: [
        function(data, headers) {
          const contentType = headers.contentType

          delete headers.contentType

          if (contentType === 'form') {
            if (!lodash.isString(data)) data = qs.stringify(data)
          }

          return data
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

        try {
          var code = data.code
          var message = data.msg || data.message

          data.message = message

          if (code && !String(code).startsWith('2')) {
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
      url: '/vstream/video/playBack',
      headers: {
        contentType: 'form'
      },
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
      url: '/vstream/video/playPip',
      headers: {
        contentType: 'form'
      },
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
      url: '/vstream/video/stopPlay',
      headers: {
        contentType: 'form'
      },
      data: {
        pipId: pipId
      }
    })
  }

  // 获取 合成视频 列表
  function getSynthesisMediaLists() {
    return request({
      method: 'GET',
      url: '/vstream/video/listTask',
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
