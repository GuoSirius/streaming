$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var NUMBER_REGEXP = DSW_CONSTANT.NUMBER_REGEXP
  var INTEGER_REGEXP = DSW_CONSTANT.INTEGER_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  // 私有常量定义 start
  var NAMESPACE = 'camera'
  var DEVICE_NAME_KEY = 'device-name'
  var DEVICE_INFORMATION_KEY = 'device-information'
  var DEVICE_STAGING_DATA_KEY = 'device-staging-data'
  var DEVICE_STAGING_DATA_DURATION = 60 * 5

  var TAKE_PHOTO_EVENT = 'take-photo'
  var TAKE_PHOTO_RESULT_EVENT = 'take-photo-result'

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
    'zlmwvp.html': DEVICE_NAME_FOR_ZLM_WVP,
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

  var DEVICE_IMAGE_LISTS = [
    DEVICE_NAME_FOR_KODA,
    DEVICE_NAME_FOR_ELOAM,
    DEVICE_NAME_FOR_HARDWARE_INTEGRATION
  ]

  var DEVICE_IFRAME_LISTS = [
    DEVICE_NAME_FOR_ZLM_WVP,
    DEVICE_NAME_FOR_H5STREAM
  ]
  // 私有常量定义 end

  var getFilePath = DSW_CONSTANT.getFilePath
  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var queryString = WindowQueryString.getQueryString()

  var deviceName = queryString.deviceName
  var deviceUsage = queryString.deviceUsage

  var camreaIndex = queryString.camreaIndex || 0

  if (INTEGER_REGEXP.test(camreaIndex)) camreaIndex = +camreaIndex

  var imageLists = queryString.imageLists
  var maxImageCount = queryString.maxImageCount

  maxImageCount = Math.max(0, Number.parseInt(maxImageCount, 10) || 0)

  var uploadUrl = queryString.uploadUrl || '/device-camera-api/uploadBase64'
  var uploadData = queryString.uploadData
  var fileField = queryString.fileField || 'base64'

  if (!lodash.isPlainObject(uploadData)) {
    if (uploadData && lodash.isString(uploadData)) uploadData = { token: uploadData }
    else uploadData = {}
  }

  var needUpload = queryString.needUpload != null && !FALSITY_REGEXP.test(queryString.needUpload)
  var needPreview = queryString.needPreview != null && !FALSITY_REGEXP.test(queryString.needPreview)
  var needOperationButton = queryString.needOperationButton != null && !FALSITY_REGEXP.test(queryString.needOperationButton)

  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var local = store.namespace(NAMESPACE)

  var handshake = null
  var appInstance = null

  var hasDirtyData = false
  var allowRefreshReload = true

  initialize()

  function initialize() {
    updateDeviceName()
    updateDeviceInformation()

    restoreStagingData()
    restoreDeviceInformation()

    initializeDevice()
    initializeApplication()

    restoreStagingData()
    restoreDeviceInformation()

    WindowQueryString.registerBeforeUnload(function(e) {
      if (!hasDirtyData && allowRefreshReload) return false

      if (hasDirtyData) stagingCurrentData()

      saveDeviceInformation()
    })
  }

  // 初始化 应用
  function initializeApplication() {
    appInstance = new Vue({
      el: '#app',
      data: function() {
        var stagingData = getStagingData()
        var deviceInformation = getDeviceInformation()

        return {
          deviceName: updateDeviceName(),

          cameraLists: [],
          cameraIndex: deviceInformation.camreaIndex,

          iframeKey: nanoid(),
          photoLists: stagingData.imageLists,

          needPreview: needPreview,
          needOperationButton: needOperationButton
        }
      },
      computed: {
        isImageMode: function() {
          var deviceName = this.deviceName

          return DEVICE_IMAGE_LISTS.includes(deviceName)
        },
        isIframeMode: function() {
          var deviceName = this.deviceName

          return DEVICE_IFRAME_LISTS.includes(deviceName)
        },
        iframeSrc: function() {
          var deviceName = this.deviceName
          var isIframeMode = this.isIframeMode

          if (!isIframeMode) return ''

          var deviceInformation = getDeviceInformation()

          return WindowQueryString.getLinkUrl(getFilePath() + '../' + deviceName, deviceInformation)
        },
        cameraCount: function() {
          var cameraLists = this.cameraLists

          return cameraLists.length || 0
        },
        photoCount: function() {
          var photoLists = this.photoLists

          return photoLists.length || 0
        },
        canTakePhoto: function() {
          var photoCount = this.photoCount

          return !maxImageCount || maxImageCount > photoCount
        }
      },
      watch: {
        deviceName: function(val, oldVal) {
          updateDeviceName(val)
        },
        cameraIndex: function(val, oldVal) {
          updateDeviceInformation({ camreaIndex: val })
        },
        photoLists: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            stagingCurrentData(val)
          }
        },
        iframeSrc: {
          immediate: true,
          handler: function(val, oldVal) {
            if (!val) {
              handshake = null

              return
            }

            this.iframeKey = nanoid()

            this.$nextTick(function() {
              handshake = initializePostmate('#streamPlayerIframe', val, !handshake)
            })
          }
        }
      },
      created: function() {
        this.DEVICE_OPTIONS = DEVICE_OPTIONS
      },
      methods: {
        commandHandler: function() {},
        takePhotoHandler: function() {},
        confirmHandler: function() {
          deleteStagingData()
        },
        refreshHandler: function() {
          refresh()
        }
      }
    })

    if (isDebugging) window.appInstance = appInstance
  }

  // 更新 设备名称
  function updateDeviceName(name, needRefresh) {
    if (lodash.isBoolean(name)) {
      needRefresh = name
      name = void 0
    }

    name = name || deviceName

    function handler() {
      if (needRefresh === true || (name !== deviceName && needRefresh !== false)) {
        deviceName = name
        local.set(DEVICE_NAME_KEY, deviceName)

        refresh()
      }

      deviceName = name
      local.set(DEVICE_NAME_KEY, deviceName)
    }

    // 手动切换 或者 页面传入
    if (name && DEVICE_NAME_LISTS.includes(name)) {
      handler()

      return deviceName
    }

    if (!name) {
      name = local.get(DEVICE_NAME_KEY, DEFAULT_DEVICE_NAME) || DEFAULT_DEVICE_NAME

      if (!deviceName) needRefresh = needRefresh === true

      return updateDeviceName(name, needRefresh)
    }

    name = lodash.toLower(name)

    var alias = DEVICE_NAME_MAP[name]
    var isValid = DEVICE_NAME_LISTS.includes(deviceName)

    name = alias || name

    // 存在别名并且已有设备无效时，由外部决定是否刷新
    if (alias && !isValid) needRefresh = needRefresh === true

    if (!DEVICE_NAME_LISTS.includes(name)) {
      name = isValid ? deviceName : local.get(DEVICE_NAME_KEY, DEFAULT_DEVICE_NAME) || DEFAULT_DEVICE_NAME

      local.remove(DEVICE_NAME_KEY)

      return updateDeviceName(name, needRefresh)
    }

    handler()

    return deviceName
  }

  // 刷新
  function refresh() {
    stagingCurrentData()
    saveDeviceInformation()

    WindowQueryString.openWindowWithSpecifiedData(location.href, {
      deviceName: deviceName,
      _cache: Date.now()
    }, false)
  }

  // 拍照
  function takePhoto() {
    handshakeModelEmit(TAKE_PHOTO_EVENT)
  }

  // 获取 图片列表
  function getImageLists() {
    handshakeModelEmit(TAKE_PHOTO_RESULT_EVENT)
  }

  // 暂存 当前数据
  function stagingCurrentData(currentData) {
    var stagingData = getStagingData()

    hasDirtyData = true

    if (lodash.isArray(currentData)) stagingData.imageLists = currentData
    else if (!lodash.isPlainObject(currentData)) currentData = {}

    var _imageLists = currentData.imageLists

    if (lodash.isArray(_imageLists)) stagingData.imageLists = _imageLists

    _imageLists = stagingData.imageLists

    _imageLists = lodash.castArray(_imageLists).filter(function(item) {
      return lodash.isPlainObject(item) && (item.path || item.base64Image)
    })

    stagingData.imageLists = _imageLists

    local.set(DEVICE_STAGING_DATA_KEY, stagingData, DEVICE_STAGING_DATA_DURATION)
  }

  // 获取 暂存数据
  function getStagingData(needIncludeInput) {
    var _imageLists = local.get(DEVICE_STAGING_DATA_KEY, {}) || {}

    var stagingData = {}

    if (lodash.isArray(_imageLists)) stagingData.imageLists = _imageLists
    else if (lodash.isPlainObject(_imageLists)) stagingData = _imageLists

    _imageLists = stagingData.imageLists

    _imageLists = lodash.castArray(_imageLists).filter(function(item) {
      return lodash.isPlainObject(item) && (item.path || item.base64Image)
    })

    imageLists = lodash.castArray(imageLists).filter(function(item) {
      return lodash.isPlainObject(item) && (item.path || item.base64Image)
    })

    if (needIncludeInput !== false) {
      if (lodash.isEmpty(_imageLists)) _imageLists = imageLists
    }

    stagingData.imageLists = _imageLists

    return stagingData
  }

  // 恢复 暂存数据
  function restoreStagingData() {
    var stagingData = getStagingData()

    if (!appInstance) return stagingData

    appInstance.photoLists = stagingData.imageLists

    return stagingData
  }

  // 删除 暂存数据
  function deleteStagingData() {
    hasDirtyData = false

    local.remove(DEVICE_STAGING_DATA_KEY)
  }

  // 保存 设备信息
  function saveDeviceInformation(deviceInformation) {
    deviceInformation = {}

    deviceInformation = lodash.merge({}, queryString)

    local.set(deviceName, deviceInformation)
  }

  // 更新 设备信息
  function updateDeviceInformation(deviceInformation) {
    deviceInformation = {}

    return saveDeviceInformation(deviceInformation)
  }

  // 获取 设备信息
  function getDeviceInformation(needIncludeInput) {
    var deviceInformation = local.get(deviceName, {}) || {}

    if (!lodash.isPlainObject(deviceInformation)) deviceInformation = {}

    if (INTEGER_REGEXP.test(camreaIndex)) camreaIndex = +camreaIndex

    var _queryString = {}

    if (needIncludeInput === true) _queryString = queryString

    deviceInformation = lodash.merge({ camreaIndex: camreaIndex }, deviceInformation, _queryString, {
      deviceName: deviceName
    })

    var _camreaIndex = deviceInformation.camreaIndex

    if (INTEGER_REGEXP.test(_camreaIndex)) _camreaIndex = +_camreaIndex
    else if (!_camreaIndex) _camreaIndex = 0

    deviceInformation.camreaIndex = _camreaIndex

    return deviceInformation
  }

  // 恢复 设备信息
  function restoreDeviceInformation() {
    var deviceInformation = getDeviceInformation()

    if (!appInstance) return deviceInformation

    appInstance.camreaIndex = deviceInformation.camreaIndex

    return deviceInformation
  }

  // 初始化 设备
  function initializeDevice() {
    updateDeviceName()
  }

  // 接口定义 start
  // 上传
  function uploadApi(base64, filename) {
    var data = lodash.merge({ filename: filename, fileName: filename }, uploadData)

    data[fileField] = base64

    if (!data.filename) data.filename = nanoid() +  + '.jpg'
    if (!data.fileName) data.fileName = nanoid() +  + '.jpg'

    if (data.filename && !/\.[a-z]{3,5}$/i.test(data.filename)) data.filename = data.filename + '.jpg'
    if (data.fileName && !/\.[a-z]{3,5}$/i.test(data.fileName)) data.fileName = data.fileName + '.jpg'

    var token = data.token || void 0
    var bearerToken = token ? 'Bearer ' + token : token

    var appToken = data.appToken || void 0
    var userToken = data.userToken || void 0

    return request({
      method: 'POST',
      url: uploadUrl,
      headers: {
        // contentType: 'file',
        AppToken: appToken,
        UserToken: userToken,
        Token: token,
        Authorization: bearerToken
      },
      data: data
    })
  }
  // 接口定义 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.takePhoto = takePhoto
  DSW_HANDSHAKE_MODEL.getImageLists = getImageLists
  // postmate-iframe end
})
