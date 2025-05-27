$(function() {
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var formatDuration = DSW_CONSTANT.formatDuration

  var queryString = WindowQueryString.getQueryString()

  var domain = queryString.domain || 'meet.jit.si'

  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var muted = !FALSITY_REGEXP.test(queryString.muted)
  var autoplay = !FALSITY_REGEXP.test(queryString.autoplay)
  var controls = queryString.controls != null && !FALSITY_REGEXP.test(queryString.controls)

  var needCheckVisibilityChange = !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var isPlaying = false
  var hasHiddenTab = false

  var jitsiMeetExternalAPI = null

  var $app = $('#app')

  var options = {
    roomName: 'JitsiMeetAPIExample123',
    parentNode: document.querySelector('#app'),
    width: '100%',
    height: '100%',
    userInfo: {
      email: 'email@jitsiexamplemail.com',
      displayName: 'John Doe'
    },
    configOverwrite: {
      startAudioOnly: true,
      TOOLBAR_BUTTONS: [],
      TOOLBAR_ALWAYS_VISIBLE: false
    },
    interfaceConfigOverwrite: {
      APP_NAME: 'DSW',
      JITSI_WATERMARK_LINK: 'http://www.dearseewe.com/',
      DEFAULT_WELCOME_PAGE_LOGO_URL: 'http://static.dearseewe.com/dsw-icon/icon.png',
      startAudioOnly: true,
      TOOLBAR_BUTTONS: [],
      TOOLBAR_ALWAYS_VISIBLE: false
    }
  }

  initializeJitsi()

  function initializeJitsi() {
    jitsiMeetExternalAPI = new JitsiMeetExternalAPI(domain, options)

    window.jitsiMeetExternalAPI = jitsiMeetExternalAPI
  }
})
