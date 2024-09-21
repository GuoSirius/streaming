$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash

  var noop = lodash.noop

  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var PLAYER_URL = 'index.html'

  var ENTRY = 'executeMethod'
  var UPDATE_POSITION_EVENT = 'postmate-update-position-event'
  var UPDATE_PROGRESS_EVENT = 'postmate-update-progress-event'
  var REALTIME_PROGRESS_EVENT = 'postmate-realtime-progress-event'

  var TRACKER_FACE_DETECTION_EVENT = 'postmate-tracker-face-detection-event'
  var FACE_API_FACE_DETECTION_EVENT = 'postmate-face-api-face-detection-event'

  window.DSW_HANDSHAKE_MODEL = {
    ENTRY: ENTRY,
    play: noop,
    pause: noop,
    stop: noop,
    refresh: noop,
    snapshot: noop,
    fullscreen: noop,
    toggleMuted: noop,
    ptzControlApi: noop,
    updateProgress: noop,
    getCurrentProgress: noop,
    emitCurrentProgress: noop,
    UPDATE_POSITION_EVENT: UPDATE_POSITION_EVENT,
    UPDATE_PROGRESS_EVENT: UPDATE_PROGRESS_EVENT,
    REALTIME_PROGRESS_EVENT: REALTIME_PROGRESS_EVENT,
    TRACKER_FACE_DETECTION_EVENT: TRACKER_FACE_DETECTION_EVENT,
    FACE_API_FACE_DETECTION_EVENT: FACE_API_FACE_DETECTION_EVENT,
    parentResizeHandler: noop,
    parentScrollHandler: noop,
    parentPositionHandler: noop,
    // MediaRecorder start
    start: noop,
    resume: noop,
    destroy: noop
    // MediaRecorder end
  }

  var queryString = WindowQueryString.getQueryString()

  var usePostMe = queryString.usePostMe != null && !FALSITY_REGEXP.test(queryString.usePostMe)

  var handshake = null
  var handshakeModel = null

  window.handshake = handshake
  window.handshakeModel = handshakeModel || Promise.resolve()

  initializePostmateModel()

  function initializePostmate(container, src, isForce) {
    if (lodash.isBoolean(src)) {
      isForce = src
      src = ''
    }

    if ((!isForce && handshake) || !window.PostmateIframe) return handshake

    var PostmateIframe = window.PostmateIframe
    PostmateIframe = PostmateIframe.PostmateIframe || PostmateIframe

    var $container = $(container).eq(0)
    var containerDom = $container.is('iframe') ? $container.get(0) : null

    if (!containerDom) return null

    src = src || $container.attr('src') || PLAYER_URL

    var _handshake = new PostmateIframe({
      container: containerDom,
      url: src
    })

    _handshake.then(function(child) {
      // console.log('child', child)

      _handshake.child = child
    })

    handshake = _handshake
    window.handshake = handshake

    return handshake
  }

  function initializePostmateModel(isForce) {
    if ((!isForce && handshakeModel) || !window.PostmateIframe) return handshakeModel

    var PostmateIframe = window.PostmateIframe
    PostmateIframe = PostmateIframe.PostmateIframe || PostmateIframe

    var _handshakeModel = new PostmateIframe.Model({
      hello: 'world',
      executeMethod: function(data) {
        if (!lodash.isPlainObject(data)) data = { methodName: data }

        var moduleName = lodash.get(data, 'moduleName')
        var methodName = lodash.get(data, 'methodName')
        var params = lodash.get(data, 'params')

        params = lodash.castArray(params)

        var module = lodash.get(DSW_HANDSHAKE_MODEL, moduleName, DSW_HANDSHAKE_MODEL)
        var method = lodash.get(module, methodName)

        if (method === noop || method === void 0) return handshakeCallGet(data)

        if (!lodash.isFunction(method)) return method

        return method.apply(null, params)
      }
    })

    _handshakeModel.then(function(parent) {
      // console.log('parent', parent)

      _handshakeModel.parent = parent
    })

    handshakeModel = _handshakeModel
    window.handshakeModel = handshakeModel

    return handshakeModel
  }

  function handshakeOn(eventName, callback) {
    if (!handshake || !lodash.isFunction(handshake.then)) return false

    handshake.then(function(child) {
      if (!child || !lodash.isFunction(child.on) || !lodash.isFunction(callback)) return

      child.on(eventName, callback)
    })

    return true
  }

  function handshakeCallGet(methodName, params) {
    if (!handshake || !lodash.isFunction(handshake.then)) return Promise.resolve()

    if (!lodash.isPlainObject(methodName)) methodName = { methodName: methodName }

    params = lodash.merge({}, methodName, { params: params })

    return handshake.then(function(child) {
      if (!child || !lodash.isFunction(child.get)) return

      return child.get(ENTRY, params)
    })
  }

  function handshakeModelEmit(eventName, data) {
    if (!handshakeModel || !lodash.isFunction(handshakeModel.then)) return false

    handshakeModel.then(function(parent) {
      if (!parent || !lodash.isFunction(parent.emit)) return

      parent.emit(eventName, data)
    })

    return true
  }

  var debounceHandshakeModelEmit = lodash.debounce(handshakeModelEmit, 300, { leading: true, trailing: false })
  var debouncePostHandshakeModelEmit = lodash.debounce(handshakeModelEmit, 300, { leading: false, trailing: true })

  window.handshakeOn = handshakeOn
  window.handshakeCallGet = handshakeCallGet
  window.handshakeModelEmit = handshakeModelEmit
  window.debounceHandshakeModelEmit = debounceHandshakeModelEmit
  window.debouncePostHandshakeModelEmit = debouncePostHandshakeModelEmit

  window.initializePostmate = initializePostmate
  window.initializePostmateModel = initializePostmateModel
})
