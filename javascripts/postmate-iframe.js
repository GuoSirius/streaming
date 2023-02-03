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
      console.log('child', child)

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
      executeMethod: lodash.rest(function(module, key, rest) {
        var _module = lodash.get(DSW_HANDSHAKE_MODEL, module, DSW_HANDSHAKE_MODEL)
        var _key = lodash.get(_module, key)

        if (!lodash.isFunction(_key)) return _key

        return _key.apply(null, rest)
      })
    })

    _handshakeModel.then(function(parent) {
      console.log('parent', parent)

      _handshakeModel.parent = parent
    })

    handshakeModel = _handshakeModel
    window.handshakeModel = handshakeModel

    return handshakeModel
  }

  window.initializePostmate = initializePostmate
  window.initializePostmateModel = initializePostmateModel
})
