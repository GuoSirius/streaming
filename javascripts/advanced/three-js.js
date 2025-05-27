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
  var ip = queryString.ip || location.hostname
  var port = queryString.port || location.port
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

  if (apiPrefix == null) apiPrefix = getFilePath().split('/').slice(3, -1).join('/') + '/../images/model'

  if (apiPrefix) {
    apiPrefix = lodash.trim(apiPrefix, '/ ')
    apiPrefix = '/' + apiPrefix
  }

  baseUrl = lodash.trimStart(baseUrl, ' ')
  baseUrl = lodash.trimEnd(baseUrl, '/ ')
  baseUrl = baseUrl + apiPrefix
  baseUrl = lodash.trimEnd(baseUrl, '/ ')

  var modelName = queryString.modelName || ''
  var modelSuffix = queryString.modelSuffix || ''
  var scriptName = queryString.scriptName || ''

  modelName = lodash.trim(modelName, '/ ') || 'handling-case/handling-case'
  modelSuffix = lodash.trim(modelSuffix, '. ') || 'gltf'

  scriptName = lodash.trim(scriptName, '/ ') || lodash.last(modelName.split('/'))
  scriptName = lodash.trim(scriptName, '/ ')

  var modelUrl = baseUrl + '/' + modelName + '.' + modelSuffix
  var scriptUrl = baseUrl + '/' + scriptName + '.js'
  var localScriptUrl = '../javascripts/advanced/three-js/' + scriptName + '.js'

  console.log(modelUrl)
  console.log(scriptUrl)
  console.log(localScriptUrl)

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var handshake = null
  var appInstance = null

  var scene = null
  var camera = null
  var renderer = null

  var $document = $(document)
  var $app = $('#app')

  var appDom = $app.get(0)

  initialize()

  async function initialize() {
    if (platform.name === IE_NAME) return alert('请使用 Chrome 等主流浏览器！！！')

    // if (forceSecureLink()) return

    initializeApplication()

    try {
      await $.getScript(localScriptUrl)
    } catch (error) {
      console.log('getScript', scriptName, error)
      await $.getScript(scriptUrl)
    }

    if (typeof initializeSceneRenderer !== 'undefined' && lodash.isFunction(initializeSceneRenderer)) {
      initializeSceneRenderer({
        modelUrl: modelUrl,
        modelName: modelName,
        modelSuffix: modelSuffix,
        appInstance: appInstance
      })
    }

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
          isFullscreen: false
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
        }
      },
      methods: {}
    })

    if (isDebugging) window.appInstance = appInstance

    return appInstance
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
  // 接口定义 end

  // THREEJS 公共方法 start
  function dumpVector2(v2, precision = 6) {
    return `${v2.x.toFixed(precision)}, ${v2.y.toFixed(precision)}`
  }

  function dumpVector3(v3, precision = 6) {
    return `${v3.x.toFixed(precision)}, ${v3.y.toFixed(precision)}, ${v3.z.toFixed(precision)}`
  }

  function dumpVector4(v4, precision = 6) {
    return `${v4.x.toFixed(precision)}, ${v4.y.toFixed(precision)}, ${v4.z.toFixed(precision)}, ${v4.w.toFixed(precision)}`
  }

  function dumpSceneObject(sceneObject, lines = [], isLast = true, prefix = '') {
    const { type = '', name = '', children = [], position, rotation, scale } = sceneObject || {}

    const localPrefix = isLast ? '└─' : '├─'
    const newPrefix = prefix + (isLast ? '  ' : '│ ')
    const dataPrefix = children.length ? (isLast ? '  │ ' : '│ │ ') : (isLast ? '    ' : '│   ')

    const lastIndex = children.length - 1

    lines.push(`${prefix}${prefix ? localPrefix : ''}${name || '*no-name*'} [${type}]`)

    lines.push(`${prefix}${dataPrefix} position: ${dumpVector3(position)}`)
    lines.push(`${prefix}${dataPrefix} rotation: ${dumpVector3(rotation)}`)
    lines.push(`${prefix}${dataPrefix} scale: ${dumpVector3(scale)}`)

    children.forEach((child, index) => {
      const isLast = index === lastIndex

      dumpSceneObject(child, lines, isLast, newPrefix)
    })

    return lines
  }

  window.dumpVector2 = dumpVector2
  window.dumpVector3 = dumpVector3
  window.dumpVector4 = dumpVector4
  window.dumpSceneObject = dumpSceneObject
  // THREEJS 公共方法 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  // postmate-iframe end
})
