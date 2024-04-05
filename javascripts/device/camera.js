$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NAMESPACE = DSW_CONSTANT.NAMESPACE
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var NUMBER_REGEXP = DSW_CONSTANT.NUMBER_REGEXP
  var INTEGER_REGEXP = DSW_CONSTANT.INTEGER_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var DEFAULT_VIEWERJS_OPTIONS = DSW_CONSTANT.DEFAULT_VIEWERJS_OPTIONS

  // 私有常量定义 start
  var DEVICE_NAMESPACE = 'camera'
  var DEVICE_NAME_KEY = 'device-name'
  var DEVICE_INFORMATION_KEY = 'device-information'
  var DEVICE_STAGING_DATA_KEY = 'device-staging-data'
  var DEVICE_STAGING_DATA_DURATION = 60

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
  var imageSrcKey = queryString.imageSrcKey || 'path'
  var maxImageCount = queryString.maxImageCount
  var needFixImageItem = queryString.needFixImageItem != null && !FALSITY_REGEXP.test(queryString.needFixImageItem)

  imageLists = fixImageLists(imageLists)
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

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var local = store.namespace(DEVICE_NAMESPACE)
  var db = localforage.createInstance({
    name: NAMESPACE,
    storeName: DEVICE_NAMESPACE
  })

  var handshake = null
  var appInstance = null
  var viewerJsInstance = null

  var isFinished = false
  var hasDirtyData = false

  var stagingData = { imageLists: [] }
  var deviceInformation = { camreaIndex: 0 }

  var $document = $(document)
  var $app = $('#app')

  // 设备控制 start
  var $deviceControlAction = $('#deviceControlAction')

  var $deviceControlFullscreen = $('#deviceControlFullscreen')
  var $deviceControlFullscreenIcon = $('#deviceControlFullscreenIcon')

  var $deviceControlRefresh = $('#deviceControlRefresh')
  var $deviceControlClose = $('#deviceControlClose')
  // 设备控制 end


  var appDom = $app.get(0)

  initialize()

  function initialize() {
    updateDeviceName()
    saveDeviceInformation(true)

    getStagingData().then(function(result) {
      initializeDevice()
      initializeApplication()

      restoreStagingData()
      restoreDeviceInformation()
    })

    screenfull.on('change', function(e) {
      if (appInstance) appInstance.isFullscreen = !!screenfull.isFullscreen

      if (screenfull.isFullscreen) {
        $deviceControlFullscreen.attr('title', '退出全屏')

        $deviceControlFullscreenIcon.removeClass('fa-arrows-alt').addClass('fa-minimize')
      } else {
        $deviceControlFullscreen.attr('title', '开启全屏')

        $deviceControlFullscreenIcon.removeClass('fa-minimize').addClass('fa-arrows-alt')
      }
    })

    if (fullscreen) fullScreen()

    WindowQueryString.registerBeforeUnload(function(e) {
      if (hasDirtyData) stagingCurrentData()
    }, false)
  }

  // 初始化 应用
  function initializeApplication() {
    appInstance = new Vue({
      el: '#app',
      data: function() {
        var deviceInformation = getDeviceInformation()

        return {
          deviceName: updateDeviceName(),
          isFullscreen: false,

          cameraLists: [],
          cameraIndex: deviceInformation.camreaIndex,

          iframeKey: nanoid(),
          photoLists: stagingData.imageLists,

          realtimePreviewImage: '',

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
        },
        fullscreenText: function() {
          var isFullscreen = this.isFullscreen

          return isFullscreen ? '退出全屏' : '开启全屏'
        }
      },
      watch: {
        deviceName: function(val, oldVal) {
          updateDeviceName(val)
        },
        cameraIndex: function(val, oldVal) {
          switchDeviceCamera(val)
          updateDeviceInformation({ camreaIndex: val })
        },
        photoLists: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            isFinished = false
            hasDirtyData = true

            stagingCurrentData(val)

            this.$nextTick(function() {
              updateViewerJs()
            })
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

        this.imageSrcKey = imageSrcKey
      },
      mounted: function() {
        initializeViewerJs()
      },
      methods: {
        commandHandler: function() {},
        takePhotoHandler: function() {
          takePhoto()
        },
        confirmHandler: function(needReset) {
          emitImageLists(needReset)
        },
        refreshHandler: function(needDeleteStagingData, useQueryString) {
          refresh(needDeleteStagingData, useQueryString)
        },
        deleteImageHandler: function(item, index) {
          deleteImageItem(index)
        },
        fullscreenHandler: function() {
          fullScreen()
        },
        openDeviceHandler: function() {
          openDevice()
        },
        closeDeviceHandler: function(needDestroy) {
          closeDevice(needDestroy)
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
      name = getDefaultDeviceName()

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
      name = isValid ? deviceName : getDefaultDeviceName()

      local.remove(DEVICE_NAME_KEY)

      return updateDeviceName(name, needRefresh)
    }

    handler()

    return deviceName
  }

  // 获取 默认设备名称
  function getDefaultDeviceName() {
    // TODO 可以考虑根据 入参特征 动态设置 默认设备名称
    var defaultDeviceName = DEFAULT_DEVICE_NAME

    defaultDeviceName = local.get(DEVICE_NAME_KEY, defaultDeviceName) || defaultDeviceName

    return defaultDeviceName
  }

  // 刷新
  function refresh(needDeleteStagingData, useQueryString) {
    needDeleteStagingData = needDeleteStagingData === true

    var promise = Promise.resolve()

    if (isFinished || needDeleteStagingData) {
      hasDirtyData = false

      promise = deleteStagingData()
    } else promise = stagingCurrentData()

    return promise.then(function(result) {
      var deviceInformation = saveDeviceInformation(useQueryString)

      deviceInformation = lodash.merge({}, deviceInformation, {
        deviceName: deviceName,
        _cache: Date.now()
      })

      var href = location.href
      href = location.origin + location.pathname

      WindowQueryString.openWindowWithSpecifiedData(href, deviceInformation, false)

      return result
    })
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

  // 拍照
  function takePhoto() {
    if (DEVICE_IFRAME_LISTS.includes(deviceName)) {
      return handshakeCallGet('snapshot').then(function(result) {
        dealTakePhotoResult(result)

        return result
      })
    }

    return new Promise(function(resolve, reject) {})
  }

  // 处理 拍照结果
  function dealTakePhotoResult(takePhotoResult) {
    takePhotoResult = fixImageItem(takePhotoResult)

    if (!takePhotoResult) return takePhotoResult

    handshakeModelEmit(TAKE_PHOTO_EVENT, takePhotoResult)

    if (!appInstance) return takePhotoResult

    var photoLists = appInstance.photoLists

    photoLists = fixImageLists(photoLists)

    photoLists.push(takePhotoResult)

    appInstance.photoLists = photoLists

    return takePhotoResult
  }

  // 获取 图片列表
  function getImageLists(needReset, needDeleteStagingData) {
    needReset = needReset === true
    needDeleteStagingData = needDeleteStagingData !== false

    var imageLists = []

    if (appInstance) {
      imageLists = appInstance.photoLists

      if (needReset) appInstance.photoLists = []
    }

    imageLists = fixImageLists(imageLists)

    var imageSrcLists = imageLists.filter(function(item) {
      return !item.base64Image && !!item[imageSrcKey]
    })

    var base64ImageLists = imageLists.filter(function(item) {
      return !!item.base64Image
    })

    var result = {
      imageLists: imageLists,
      imageSrcLists: imageSrcLists,
      base64ImageLists: base64ImageLists
    }

    handshakeModelEmit(TAKE_PHOTO_RESULT_EVENT, result)

    if (needDeleteStagingData) {
      isFinished = true
      hasDirtyData = false

      deleteStagingData()
    }

    return result
  }

  function emitImageLists(needReset, needDeleteStagingData) {
    return getImageLists(needReset, needDeleteStagingData)
  }

  // 设置 图片列表
  function setImageLists(imageLists) {
    imageLists = fixImageLists(imageLists)

    stagingCurrentData(imageLists)

    if (!appInstance) return

    appInstance.photoLists = imageLists
  }

  // 清空 图片列表
  function clearImageLists() {
    setImageLists([])
  }

  // 删除 指定图片
  function deleteImageItem(index, needLists) {
    if (!appInstance) return null

    var photoLists = appInstance.photoLists

    photoLists = fixImageLists(photoLists)

    var deletedImageLists = photoLists.splice(index, 1)

    appInstance.photoLists = photoLists

    if (needLists !== true) deletedImageLists = deletedImageLists[0]

    return deletedImageLists
  }

  function isValidImageItem(imageItem, needValid) {
    needValid = needValid === true

    var isValid = lodash.isPlainObject(imageItem) && !!(imageItem[imageSrcKey] || imageItem.base64Image)

    if (!isValid || !needValid) return isValid

    var imageSrc = imageItem[imageSrcKey]
    var base64Image = imageItem.base64Image

    isValid =
      !!(imageSrc || base64Image) &&
      (!imageSrc || CustomValidator.LINK_URL_REGEXP.test(imageSrc)) &&
      (!base64Image || CustomValidator.BASE64_URL_REGEXP.test(base64Image))

    return isValid
  }

  function fixImageItem(imageItem, needFixImage, needNull, isRecursion) {
    needNull = needNull !== false
    isRecursion = isRecursion === true
    needFixImage = needFixImage == null ? needFixImageItem : !!needFixImage

    if (isValidImageItem(imageItem, isRecursion)) {
      if (!needFixImage || isRecursion) return imageItem

      var imageSrc = imageItem[imageSrcKey]
      var base64Image = imageItem.base64Image

      if (CustomValidator.LINK_URL_REGEXP.test(base64Image)) {
        if (CustomValidator.LINK_URL_REGEXP.test(imageSrc)) delete imageItem.base64Image
        else if (CustomValidator.BASE64_URL_REGEXP.test(imageSrc)) {
          imageItem[imageSrcKey] = base64Image
          imageItem.base64Image = imageSrc
        } else {
          imageItem[imageSrcKey] = base64Image
          delete imageItem.base64Image
        }
      } else if (CustomValidator.BASE64_URL_REGEXP.test(base64Image)) {
        if (CustomValidator.LINK_URL_REGEXP.test(imageSrc)) {
          // TODO 什么都不做？？？
        } else delete imageItem[imageSrcKey]
      } else {
        delete imageItem.base64Image

        if (CustomValidator.LINK_URL_REGEXP.test(imageSrc)) {
          // TODO 什么都不做？？？
        } else if (CustomValidator.BASE64_URL_REGEXP.test(imageSrc)) {
          imageItem.base64Image = imageSrc
          delete imageItem[imageSrcKey]
        } else delete imageItem[imageSrcKey]
      }

      return fixImageItem(imageItem, needFixImage, needNull, true)
    }

    if (CustomValidator.LINK_URL_REGEXP.test(imageItem)) {
      var _imageItem = {}

      _imageItem[imageSrcKey] = imageItem

      return _imageItem
    }

    if (CustomValidator.BASE64_URL_REGEXP.test(imageItem)) return { base64Image: imageItem }

    return needNull ? null : imageItem
  }

  function fixImageLists(imageLists, needFixImage) {
    needFixImage = needFixImage == null ? needFixImageItem : !!needFixImage

    imageLists = lodash.castArray(imageLists)
      .map(function(item) {
        return fixImageItem(item, needFixImage)
      })
      .filter(function(item) {
        return isValidImageItem(item, needFixImage)
      })

    return imageLists
  }

  // 暂存 当前数据
  function stagingCurrentData(currentData, needIncludeInput) {
    return getStagingData(needIncludeInput).then(function(result) {
      var _stagingData = result

      if (lodash.isArray(currentData)) currentData = { imageLists: currentData }
      else if (!lodash.isPlainObject(currentData)) currentData = {}

      var _imageLists = currentData.imageLists

      if (appInstance) {
        if (!lodash.isArray(_imageLists)) _imageLists = appInstance.photoLists
      }

      if (lodash.isArray(_imageLists)) _stagingData.imageLists = _imageLists

      _imageLists = _stagingData.imageLists
      _imageLists = fixImageLists(_imageLists)

      _stagingData.imageLists = _imageLists

      return db.setItem(DEVICE_STAGING_DATA_KEY, _stagingData).then(function(result) {
        stagingData = _stagingData

        local.set(DEVICE_STAGING_DATA_KEY, _stagingData && {}, DEVICE_STAGING_DATA_DURATION)

        return result
      })
    })
  }

  // 获取 暂存数据
  function getStagingData(needIncludeInput) {
    needIncludeInput = needIncludeInput !== false

    var hasStagingData = local.has(DEVICE_STAGING_DATA_KEY)

    var deleteStagingDataPromise = Promise.resolve()

    if (!hasStagingData) deleteStagingDataPromise = deleteStagingData()

    return deleteStagingDataPromise.then(function(result) {
      return db.getItem(DEVICE_STAGING_DATA_KEY).then(function(result) {
        var _stagingData = local.get(DEVICE_STAGING_DATA_KEY, {}) || {}

        _stagingData = result

        if (lodash.isArray(_stagingData)) _stagingData = { imageLists: _stagingData }
        else if (!lodash.isPlainObject(_stagingData)) _stagingData = {}

        var _imageLists = _stagingData.imageLists

        _imageLists = fixImageLists(_imageLists)

        if (!hasStagingData && needIncludeInput) {
          if (lodash.isEmpty(_imageLists)) _imageLists = imageLists
        }

        _stagingData.imageLists = _imageLists

        stagingData = _stagingData

        return _stagingData
      })
    })
  }

  // 恢复 暂存数据
  function restoreStagingData(needIncludeInput) {
    return getStagingData(needIncludeInput).then(function(result) {
      hasDirtyData = false

      if (!appInstance) return result

      appInstance.photoLists = result.imageLists

      return result
    })
  }

  // 删除 暂存数据
  function deleteStagingData() {
    return db.removeItem(DEVICE_STAGING_DATA_KEY).then(function(result) {
      hasDirtyData = false

      local.remove(DEVICE_STAGING_DATA_KEY)

      stagingData = { imageLists: [] }

      return result
    })
  }

  // 保存 设备信息
  function saveDeviceInformation(needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    local.set(deviceName, _deviceInformation)

    return _deviceInformation
  }

  // 更新 设备信息
  function updateDeviceInformation(currentDeviceInformation, needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    if (!lodash.isPlainObject(currentDeviceInformation)) currentDeviceInformation = {}

    _deviceInformation = lodash.mergeWith({}, _deviceInformation, currentDeviceInformation, function(destValue, srcValue, key, dest, src, stack) {
      if (!lodash.isArray(destValue) && !lodash.isArray(srcValue)) return

      return lodash.isFunction(srcValue) ? srcValue : lodash.cloneDeep(srcValue)
    })

    local.set(deviceName, _deviceInformation)

    return _deviceInformation
  }

  // 获取 设备信息
  function getDeviceInformation(needIncludeInput) {
    needIncludeInput = needIncludeInput == null ? null : !!needIncludeInput

    var _deviceInformation = local.get(deviceName, {}) || {}

    if (!lodash.isPlainObject(_deviceInformation)) _deviceInformation = {}

    var source = _deviceInformation
    var destination = queryString

    if (needIncludeInput === true) {
      source = queryString
      destination = _deviceInformation
    } else if (needIncludeInput === false) {
      source = {}
      destination = _deviceInformation
    }

    _deviceInformation = lodash.mergeWith(
      { camreaIndex: camreaIndex },
      destination,
      source,
      { deviceName: deviceName },
      function(destValue, srcValue, key, dest, src, stack) {
        if (!lodash.isArray(destValue) && !lodash.isArray(srcValue)) return

        return lodash.isFunction(srcValue) ? srcValue : lodash.cloneDeep(srcValue)
      }
    )

    var _camreaIndex = _deviceInformation.camreaIndex

    if (INTEGER_REGEXP.test(_camreaIndex)) _camreaIndex = +_camreaIndex
    else if (!_camreaIndex) _camreaIndex = 0

    _deviceInformation.camreaIndex = _camreaIndex

    deviceInformation = _deviceInformation

    return _deviceInformation
  }

  // 恢复 设备信息
  function restoreDeviceInformation(needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    if (!appInstance) return _deviceInformation

    appInstance.camreaIndex = _deviceInformation.camreaIndex

    return _deviceInformation
  }

  function initializeViewerJs(isForce) {
    isForce = isForce === true

    if (viewerJsInstance instanceof Viewer && !isForce) return viewerJsInstance

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.destroy()

    viewerJsInstance = null

    if (!appInstance) return viewerJsInstance

    var element = appInstance.$refs.devicePreviewLists

    if (!element) return viewerJsInstance

    viewerJsInstance = new Viewer(element, DEFAULT_VIEWERJS_OPTIONS)

    return viewerJsInstance
  }

  function updateViewerJs() {
    initializeViewerJs()

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.update()
  }

  // 打开 设备
  function openDevice() {}

  // 关闭 设备
  function closeDevice(needDestroy) {
    needDestroy = needDestroy === true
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
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  DSW_HANDSHAKE_MODEL.openDevice = openDevice
  DSW_HANDSHAKE_MODEL.closeDevice = closeDevice
  DSW_HANDSHAKE_MODEL.getImageLists = getImageLists
  DSW_HANDSHAKE_MODEL.setImageLists = setImageLists
  DSW_HANDSHAKE_MODEL.clearImageLists = clearImageLists
  DSW_HANDSHAKE_MODEL.deleteImageItem = deleteImageItem
  // postmate-iframe end
})
