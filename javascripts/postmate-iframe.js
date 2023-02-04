$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash

  var PLAYER_URL = 'index.html'
  window.DSW_HANDSHAKE_MODEL = {}

  var queryString = parse(location.search.slice(1))

  var handshake = null
  var handshakeModel = null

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
        var moduleName = lodash.get(data, 'moduleName')
        var methodName = lodash.get(data, 'methodName')
        var params = lodash.get(data, 'params')

        params = lodash.castArray(params)

        var module = lodash.get(DSW_HANDSHAKE_MODEL, moduleName, DSW_HANDSHAKE_MODEL)
        var method = lodash.get(module, methodName)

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

  window.initializePostmate = initializePostmate
  window.initializePostmateModel = initializePostmateModel
})
