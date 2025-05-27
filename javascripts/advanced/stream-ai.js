$(function() {
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var getFilePath = DSW_CONSTANT.getFilePath
  var forceSecureLink = DSW_CONSTANT.forceSecureLink

  // 私有常量定义 start
  // 私有常量定义 end

  var queryString = WindowQueryString.getQueryString()

  var protocol = queryString.protocol || location.protocol
  var ip = queryString.ip || ''
  var port = queryString.port || ''
  var host = queryString.host || ''

  protocol = lodash.trim(protocol, ': ')
  protocol = !protocol || NONE_REGEXP.test(protocol) ? location.protocol : protocol
  protocol = lodash.trim(protocol, ': ')
  protocol += ':'

  var isHttps = /^\s*https:$/i.test(protocol)

  if (!host && ip) host = ip + (port ? ':' + port : port)

  var baseUrl = queryString.baseUrl
  var apiPrefix = queryString.apiPrefix

  if (!baseUrl) {
    if (host) baseUrl = protocol + '//' + host
    else baseUrl = '//10.74.1.13:18080'
  }

  if (apiPrefix == null) apiPrefix = '/clfx/chat/sendMessageByStreaming'
  else if (apiPrefix) {
    apiPrefix = lodash.trim(apiPrefix, '/ ')
    apiPrefix = '/' + apiPrefix
  }

  baseUrl = lodash.trimStart(baseUrl, ' ')
  baseUrl = lodash.trimEnd(baseUrl, '/ ')
  baseUrl = baseUrl + apiPrefix
  baseUrl = lodash.trimEnd(baseUrl, '/ ')

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var handshake = null
  var appInstance = null
  var viewerJsInstance = null
  var streamAIInstance = null
  var abortControllerInstance = null

  var $document = $(document)
  var $app = $('#app')

  var appDom = $app.get(0)

  initialize()

  function initialize() {
    if (platform.name === IE_NAME) return alert('请使用 Chrome 等主流浏览器！！！')

    // if (forceSecureLink()) return

    initializeStreamAI()
    initializeApplication()

    screenfull.on('change', function(e) {
      if (appInstance) appInstance.isFullscreen = !!screenfull.isFullscreen
    })

    if (fullscreen) fullScreen()

    WindowQueryString.registerBeforeUnload(function(e) {
      // terminateTask()
    }, false)
  }

  // 初始化 应用
  function initializeApplication() {
    if (appInstance instanceof Vue) return appInstance

    appInstance = new Vue({
      el: '#app',
      data: function() {
        return {
          random: Date.now(),
          isFullscreen: false,

          formModel: {},

          formRules: {},

          qaLists: [],

          userQuestion: '输出常用数据格式以及相应的示例数据',
          isAnswerQuestion: false,
          enableAutoScroll: true
        }
      },
      computed: {
        canOperate: function() {
          var random = this.random

          return true
        },
        fullscreenText: function() {
          var isFullscreen = this.isFullscreen

          return isFullscreen ? '退出全屏' : '开启全屏'
        },
        hasQA: function() {
          var qaLists = this.qaLists

          return !!qaLists.length
        },
        hasQuestion: function() {
          var questionContent = this.questionContent

          return !!questionContent
        },
        questionContent: function() {
          var userQuestion = this.userQuestion

          var questionContent = lodash.trim(userQuestion)

          return questionContent
        },
        sendButtonText: function() {
          var isAnswerQuestion = this.isAnswerQuestion

          var buttonText = '发送'

          if (isAnswerQuestion) buttonText = '停止'

          return buttonText
        },
        scrollButtonText: function() {
          var enableAutoScroll = this.enableAutoScroll

          var buttonText = '自动滚动'

          if (!enableAutoScroll) buttonText = '手动滚动'

          return buttonText
        }
      },
      methods: {
        crlfHandler: function(e) {
          e.preventDefault()

          this.sendHandler()
        },
        enterHandler: function(e) {},
        sendHandler: function(needStop) {
          var self = this

          var qaLists = this.qaLists
          var hasQuestion = this.hasQuestion
          var questionContent = this.questionContent
          var isAnswerQuestion = this.isAnswerQuestion

          needStop = needStop === true

          if (isAnswerQuestion) {
            if (!needStop || !abortControllerInstance) return

            this.isAnswerQuestion = false

            abortControllerInstance.abort()

            return
          }

          if (!hasQuestion) return

          this.userQuestion = ''
          this.isAnswerQuestion = true
          this.enableAutoScroll = true

          var questionId = nanoid()
          var dayjsInstance = dayjs()

          var qaItem = {
            id: questionId,
            answer: '',
            question: questionContent,
            createDatetime: dayjsInstance.format(),
            answerDatetime: '',
            answerDuration: '', // 2
            renderDuration: '', // 3
            thinkingDuration: '', // 1
            thinkingStatusText: '请求中……',
            questionDatetime: dayjsInstance.format(),
          }

          qaLists.push(qaItem)

          this.$nextTick(function() {
            var contentDom = document.querySelector('#AI_' + questionId + '_content')

            var hasError = false

            chatApi(questionContent, questionId, function(result) {
              var enableAutoScroll = self.enableAutoScroll

              if (!qaItem.answerDatetime) {
                qaItem.answerDatetime = dayjs().format()
                qaItem.thinkingStatusText = '思考中……'
              }

              streamAIInstance.echo(result, enableAutoScroll, contentDom)
            })
              .finally(function() {
                if (!qaItem.answerDatetime) {
                  qaItem.answerDatetime = dayjs().format()
                  qaItem.thinkingStatusText = '思考中……'
                }
              })
              .then(function(result) {
                qaItem.answer = result.fullText
                qaItem.answerDuration = dayjs().diff(qaItem.answerDatetime, 'second')
                qaItem.thinkingStatusText += ', 回答用时(' + qaItem.answerDuration + ')秒'
              })
              .catch(function(error) {
                hasError = true

                qaItem.thinkingStatusText = lodash.get(error, 'message') || '响应异常终止！！！'
              })
              .finally(function() {
                self.isAnswerQuestion = false
              })
          })
        },
        scrollHandler: function(enableAutoScroll) {
          if (enableAutoScroll == null) enableAutoScroll = this.enableAutoScroll

          this.enableAutoScroll = !!enableAutoScroll
        }
      }
    })

    if (isDebugging) window.appInstance = appInstance

    return appInstance
  }

  function initializeStreamAI() {
    if (streamAIInstance instanceof StreamAI.StreamAI) return streamAIInstance

    streamAIInstance = new StreamAI.StreamAI()

    streamAIInstance.on(StreamAI.STREAM_AI_ECHO_PATCHED_EVENT, function(validElement, newVNodeElement, contentDom, newVNode, isFinished, streamAI) {
      var vnodeChildren = lodash.get(newVNode, 'children')

      if (isFinished || (lodash.isArray(vnodeChildren) && vnodeChildren.length > 1)) {
        var qaItem = lodash.last(appInstance.qaLists)

        if (qaItem.thinkingDuration) return

        qaItem.thinkingDuration = dayjs().diff(qaItem.answerDatetime, 'second')
        qaItem.thinkingStatusText = '已深度思考(用时' + qaItem.thinkingDuration + '秒)'
      }
    })

    streamAIInstance.on(StreamAI.STREAM_AI_ECHO_FINISHED_EVENT, function(validElement, newVNodeElement, contentDom, newVNode, streamAI) {
      var qaItem = lodash.last(appInstance.qaLists)

      qaItem.renderDuration = dayjs().diff(qaItem.answerDatetime, 'second')
      qaItem.thinkingStatusText += ', 渲染用时(' + qaItem.renderDuration + ')秒'
    })

    return streamAIInstance
  }

  // 刷新
  function refresh() {
    window.location.reload()
  }

  // 全屏
  function fullScreen() {
    var _appDom = appDom

    if (appInstance && appInstance.$el) _appDom = appInstance.$el

    _appDom = document.documentElement || document.body || _appDom

    if (!screenfull.isEnabled || !_appDom) return

    if (screenfull.isFullscreen) screenfull.exit()
    else screenfull.request(_appDom)
  }

  // 接口定义 start
  // 对话
  async function chatApi(query, userId, callback) {
    if (lodash.isFunction(userId)) {
      callback = userId
      userId = null
    }

    userId = userId == null ? nanoid() : userId

    abortControllerInstance = new AbortController()

    var result = null
    var response = null

    try {
      response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Accept': 'text/event-stream',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query, userId }),
        signal: abortControllerInstance.signal
      })

      result = await StreamAI.decodeResponseStream(response, callback)
    } catch (error) {
      abortControllerInstance = null

      return Promise.reject(error)
    } finally {
      abortControllerInstance = null
    }

    return result
  }
  // 接口定义 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  // postmate-iframe end
})
