$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash

  var getParentIframeInformation = WindowQueryString.getParentIframeInformation

  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var ENTRY = DSW_HANDSHAKE_MODEL.ENTRY
  var UPDATE_POSITION_EVENT = DSW_HANDSHAKE_MODEL.UPDATE_POSITION_EVENT

  var queryString = WindowQueryString.getQueryString()

  var src = queryString.postmateIframe || 'zlm-wvp.html'

  var needHackScroll = queryString.needHackScroll != null && !FALSITY_REGEXP.test(queryString.needHackScroll)

  var $document = $(document)
  var $app = $('#app')
  var $postmateIframe = $('#postmateIframe')

  var handshake = null

  initializePostmateIframe()

  function initializePostmateIframe() {
    hackScroll()

    handshake = initializePostmate($postmateIframe, src)
    window.postmateHandshake = handshake

    if (!handshake) return

    handshake.then(function(child) {
      var resizeHandler = lodash.debounce(function(e) {
        var params = getParentIframeInformation($postmateIframe)

        child.get(ENTRY, { methodName: 'parentResizeHandler', params: params })
      }, 100, { leading: true, trailing: true, maxWait: 300 })

      var scrollHandler = lodash.throttle(function(e) {
        var params = getParentIframeInformation($postmateIframe)

        child.get(ENTRY, { methodName: 'parentScrollHandler', params: params })
      }, 100, { leading: true, trailing: true })

      child.on(UPDATE_POSITION_EVENT, function() {
        var params = getParentIframeInformation($postmateIframe)

        child.get(ENTRY, { methodName: 'parentPositionHandler', params: params })
      })

      $(window).on('resize', resizeHandler).on('scroll', scrollHandler)
    })
  }

  function hackScroll() {
    if (!needHackScroll) return

    $app.css({
      height: 'auto',
      overflow: 'auto'
    })

    $postmateIframe.css({
      display: 'block',
      width: '500px',
      height: '300px',
      // margin: '0 auto'
      margin: '960px auto'
      // margin: '0 auto 1200px'
    })
  }
})
