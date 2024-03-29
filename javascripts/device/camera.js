$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  // 私有常量定义 start
  var DEVICE_NAME_FOR_KODA = 'koda' // 广州科达，最初用于血样管理系统
  var DEVICE_NAME_FOR_ELOAM = 'eloam' // 良田高拍仪
  var DEVICE_NAME_FOR_ZLM_WVP = 'zlm-wvp.html' // 基于自研流媒体的 网络摄像头
  var DEVICE_NAME_FOR_H5STREAM = 'h5stream.html' // 基于零视流媒体的 网络摄像头
  var DEVICE_NAME_FOR_HARDWARE_INTEGRATION = 'dsw-usb' // 基于 DSW 硬件集成服务的 USB 摄像头

  var DEFAULT_DEVICE_NAME = DEVICE_NAME_FOR_ELOAM

  var DEVICE_OPTIONS = [
    { label: '良田高拍仪-HTTP', value: DEVICE_NAME_FOR_KODA },
    { label: '良田高拍仪-WEBSOCKET', value: DEVICE_NAME_FOR_ELOAM },
    { label: '自研网络摄像头', value: DEVICE_NAME_FOR_ZLM_WVP },
    { label: '零视网络摄像头', value: DEVICE_NAME_FOR_H5STREAM },
    { label: 'USB 摄像头-DSW 硬件服务', value: DEVICE_NAME_FOR_HARDWARE_INTEGRATION }
  ]

  var DEVICE_NAME_MAP = {
    'zlm-wvp': DEVICE_NAME_FOR_ZLM_WVP,
    zlmwvp: DEVICE_NAME_FOR_ZLM_WVP,
    h5stream: DEVICE_NAME_FOR_H5STREAM,
  }

  var DEVICE_NAME_LISTS = [
    DEVICE_NAME_FOR_KODA,
    DEVICE_NAME_FOR_ELOAM,
    DEVICE_NAME_FOR_ZLM_WVP,
    DEVICE_NAME_FOR_H5STREAM,
    DEVICE_NAME_FOR_HARDWARE_INTEGRATION
  ]
  // 私有常量定义 end

  var getFilePath = DSW_CONSTANT.getFilePath
  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = WindowQueryString.getQueryString()

  var deviceName = queryString.deviceName || DEFAULT_DEVICE_NAME

  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var appInstance = null

  initialize()

  function initialize() {
    initializeDevice()

    initializeApplication()
  }

  // 初始化应用
  function initializeApplication() {
    appInstance = new Vue({
      el: '#app',
      data: function() {},
      created: function() {},
      methods: {}
    })

    window.appInstance = appInstance
  }

  // 初始化设备
  function initializeDevice() {}

  // 接口定义 start
  // 接口定义 end

  // postmate-iframe start
  // DSW_HANDSHAKE_MODEL.start = start
  // DSW_HANDSHAKE_MODEL.pause = pause
  // DSW_HANDSHAKE_MODEL.resume = resume
  // DSW_HANDSHAKE_MODEL.stop = stop
  // DSW_HANDSHAKE_MODEL.destroy = destroy
  // postmate-iframe end
})
