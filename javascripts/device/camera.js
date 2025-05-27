$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NAMESPACE = DSW_CONSTANT.NAMESPACE
  var IS_SECURE_LINK = DSW_CONSTANT.IS_SECURE_LINK
  var IS_ELECTRON_APPLICATION = DSW_CONSTANT.IS_ELECTRON_APPLICATION
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var NUMBER_REGEXP = DSW_CONSTANT.NUMBER_REGEXP
  var INTEGER_REGEXP = DSW_CONSTANT.INTEGER_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var DEFAULT_VIEWERJS_OPTIONS = DSW_CONSTANT.DEFAULT_VIEWERJS_OPTIONS

  var forceSecureLink = DSW_CONSTANT.forceSecureLink

  var DESKTOP_DEVICE_ID_REGEXP = /\s*desktop(?:\s*-+\s*(.*?))?\s*$/i

  var DEFAULT_VIDEO_DEVICE_ID = 'default-video-device-id-' + nanoid()
  var DESKTOP_VIDEO_DEVICE_ID = 'desktop-video-device-id-' + nanoid()
  var DEFAULT_VIDEO_SOURCE_LISTS = [
    { label: '默认视频源', deviceId: DEFAULT_VIDEO_DEVICE_ID, value: DEFAULT_VIDEO_DEVICE_ID },
    { label: '桌面视频源', deviceId: DESKTOP_VIDEO_DEVICE_ID, value: DESKTOP_VIDEO_DEVICE_ID }
  ]

  // 私有常量定义 start
  var DEVICE_NAMESPACE = 'camera'
  var DEVICE_NAME_KEY = 'device-name'
  var DEVICE_INFORMATION_KEY = 'device-information'
  var DEVICE_STAGING_DATA_KEY = 'device-staging-data'
  var DEVICE_STAGING_DATA_DURATION = 60

  var TAKE_PHOTO_EVENT = 'take-photo'
  var TAKE_PHOTO_RESULT_EVENT = 'take-photo-result'
  var TAKE_PHOTO_CANCEL_EVENT = 'take-photo-cancel'

  var DEVICE_NAME_FOR_LONGJOY = 'longjoy' // 朗悦高拍仪，最初用于血样管理系统
  var DEVICE_NAME_FOR_ELOAM = 'eloam' // 良田高拍仪
  var DEVICE_NAME_FOR_ELOAM_DOMESTIC = 'eloam-domestic' // 良田高拍仪，国产化
  var DEVICE_NAME_FOR_ZLM_WVP = 'zlm-wvp.html' // 基于自研流媒体的 网络摄像头
  var DEVICE_NAME_FOR_H5STREAM = 'h5stream.html' // 基于零视流媒体的 网络摄像头
  var DEVICE_NAME_FOR_USB = 'usb-ssl' // 基于 SSL(HTTPS) 的 USB 摄像头
  var DEVICE_NAME_FOR_USB_DSW = 'usb-dsw' // 基于 DSW 硬件集成服务的 USB 摄像头

  var DEFAULT_DEVICE_NAME = DEVICE_NAME_FOR_ELOAM_DOMESTIC

  var DEVICE_OPTIONS = [
    { label: '朗悦高拍仪', value: DEVICE_NAME_FOR_LONGJOY },
    { label: '良田高拍仪-WEBSOCKET', value: DEVICE_NAME_FOR_ELOAM },
    { label: '良田高拍仪-HTTP-国产化', value: DEVICE_NAME_FOR_ELOAM_DOMESTIC },
    { label: '自研网络摄像头', value: DEVICE_NAME_FOR_ZLM_WVP },
    { label: '零视网络摄像头', value: DEVICE_NAME_FOR_H5STREAM },
    // { label: 'USB 摄像头-HTTPS', value: DEVICE_NAME_FOR_USB },
    { label: 'USB 摄像头-DSW 硬件服务', value: DEVICE_NAME_FOR_USB_DSW }
  ]

  var DEVICE_NAME_MAP = {
    koda: DEVICE_NAME_FOR_LONGJOY,
    langyue: DEVICE_NAME_FOR_LONGJOY,
    'eloam-websocket': DEVICE_NAME_FOR_ELOAM,
    'eloam-http': DEVICE_NAME_FOR_ELOAM_DOMESTIC,
    'zlmwvp.html': DEVICE_NAME_FOR_ZLM_WVP,
    'zlm-wvp': DEVICE_NAME_FOR_ZLM_WVP,
    zlmwvp: DEVICE_NAME_FOR_ZLM_WVP,
    h5stream: DEVICE_NAME_FOR_H5STREAM,
    usb: DEVICE_NAME_FOR_USB
  }

  var DEVICE_NAME_LISTS = [
    DEVICE_NAME_FOR_LONGJOY,
    DEVICE_NAME_FOR_ELOAM,
    DEVICE_NAME_FOR_ELOAM_DOMESTIC,
    DEVICE_NAME_FOR_ZLM_WVP,
    DEVICE_NAME_FOR_H5STREAM,
    // DEVICE_NAME_FOR_USB,
    DEVICE_NAME_FOR_USB_DSW
  ]

  var DEVICE_IMAGE_LISTS = [
    DEVICE_NAME_FOR_LONGJOY,
    DEVICE_NAME_FOR_ELOAM,
    DEVICE_NAME_FOR_ELOAM_DOMESTIC,
    DEVICE_NAME_FOR_USB_DSW
  ]

  var DEVICE_STREAM_LISTS = [DEVICE_NAME_FOR_USB]

  var DEVICE_IFRAME_LISTS = [
    DEVICE_NAME_FOR_ZLM_WVP,
    DEVICE_NAME_FOR_H5STREAM
  ]

  var DEVICE_SECURE_LISTS = [DEVICE_NAME_FOR_USB]

  if (IS_SECURE_LINK || IS_ELECTRON_APPLICATION) {
    DEVICE_OPTIONS.push({ label: 'USB 摄像头-HTTPS', value: DEVICE_NAME_FOR_USB })
    DEVICE_NAME_LISTS.push(DEVICE_NAME_FOR_USB)
  }
  // 私有常量定义 end

  var getFilePath = DSW_CONSTANT.getFilePath
  var formatDuration = DSW_CONSTANT.formatDuration
  var calculateDuration = DSW_CONSTANT.calculateDuration

  var local = store.namespace(DEVICE_NAMESPACE)
  var db = localforage.createInstance({
    name: NAMESPACE,
    storeName: DEVICE_NAMESPACE
  })

  var queryString = WindowQueryString.getQueryString()

  var deviceName = queryString.deviceName
  var deviceUsage = queryString.deviceUsage

  var device = getDeviceNameAndAlias(deviceName, true)
  var isValidAliasName = device.isValidAliasName
  var isValidDeviceName = device.isValidDeviceName

  var deviceIp = queryString.deviceIp || void 0
  var devicePort = queryString.devicePort || void 0
  var isForceWindows = TRUTH_REGEXP.test(devicePort)

  if (!CustomValidator.IP_REGEXP.test(deviceIp) && lodash.toLower(deviceIp) !== 'localhost') deviceIp = void 0

  devicePort = CustomValidator.checkPort(devicePort, false) ? +devicePort : void 0

  var cameraIndex = queryString.cameraIndex || ''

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
  var allowSwitchDevice = queryString.allowSwitchDevice != null && !FALSITY_REGEXP.test(queryString.allowSwitchDevice)
  var allowEmptyConfirm = queryString.allowEmptyConfirm != null && !FALSITY_REGEXP.test(queryString.allowEmptyConfirm)
  var needOperationButton = queryString.needOperationButton != null && !FALSITY_REGEXP.test(queryString.needOperationButton)

  var hasAudio = queryString.hasAudio != null && !FALSITY_REGEXP.test(queryString.hasAudio)

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var handshake = null
  var appInstance = null
  var deviceInstance = null
  var viewerJsInstance = null

  var isFinished = false
  var hasDirtyData = false

  var stagingData = { imageLists: [] }
  var deviceInformation = { cameraIndex: '' }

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
    saveDeviceInformation()

    getStagingData().then(function(result) {
      initializeApplication()

      // 设备初始化可能会出现同步操作的情况
      initializeDevice()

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
          random: Date.now(),
          deviceName: updateDeviceName(),
          isFullscreen: false,
          isMuted: true,

          cameraLists: [],
          cameraIndex: deviceInformation.cameraIndex,

          iframeKey: nanoid(),
          photoLists: stagingData.imageLists,

          isTakingPhoto: false,
          mediaStream: null,
          realtimePreviewImage: '',

          needPreview: needPreview,
          allowSwitchDevice: allowSwitchDevice,
          allowEmptyConfirm: allowEmptyConfirm,
          needOperationButton: needOperationButton
        }
      },
      computed: {
        canOperate: function() {
          var random = this.random

          return !!deviceInstance
        },
        isImageMode: function() {
          var deviceName = this.deviceName

          return DEVICE_IMAGE_LISTS.includes(deviceName)
        },
        isStreamMode: function() {
          var deviceName = this.deviceName

          return DEVICE_STREAM_LISTS.includes(deviceName)
        },
        isIframeMode: function() {
          var deviceName = this.deviceName

          return DEVICE_IFRAME_LISTS.includes(deviceName)
        },
        isSecureMode: function() {
          var deviceName = this.deviceName

          return DEVICE_SECURE_LISTS.includes(deviceName)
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
        canConfirm: function() {
          var photoCount = this.photoCount
          var allowEmptyConfirm = this.allowEmptyConfirm

          return !!photoCount || allowEmptyConfirm
        },
        canTakePhoto: function() {
          var random = this.random
          var photoCount = this.photoCount
          var mediaStream = this.mediaStream
          var isStreamMode = this.isStreamMode
          var isIframeMode = this.isIframeMode
          var isTakingPhoto = this.isTakingPhoto
          var realtimePreviewImage = this.realtimePreviewImage

          return (
            !isTakingPhoto &&
            (!maxImageCount || maxImageCount > photoCount) &&
            (isIframeMode || (isStreamMode && !!mediaStream) || !!(deviceInstance && realtimePreviewImage))
          )
        },
        hasAudio: function() {
          return hasAudio
        },
        mutedText: function() {
          var isMuted = this.isMuted

          return isMuted ? '关闭静音' : '开启静音'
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
        isMuted: function(val, oldVal) {
          val = !!val

          this.isMuted = val
        },
        needPreview: function(val, oldVal) {
          val = !!val

          this.needPreview = val

          if (!val) return

          this.$nextTick(function() {
            updateViewerJs()
          })
        },
        cameraIndex: function(val, oldVal) {
          // if (oldVal != null) closeCamera(oldVal)

          debouncedSwitchCamera(val)

          updateDeviceInformation({ cameraIndex: val })
        },
        realtimePreviewImage: function(val, oldVal) {
          var isImageMode = this.isImageMode

          if (!isImageMode || !val) updateFaceTrack(this, true)
          else if (!oldVal) updateFaceTrack(this, 'deviceRealtimePreviewImage')
        },
        photoLists: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            isFinished = false
            hasDirtyData = true

            var needPreview = this.needPreview

            stagingCurrentData(val)

            if (!needPreview) return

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
        initializeViewerJs(void 0, this)
      },
      methods: {
        commandHandler: function() {},
        takePhotoHandler: function() {
          takePhoto(true)
        },
        confirmHandler: function(needReset) {
          emitImageLists(needReset)
        },
        cancelHandler: function() {
          handshakeModelEmit(TAKE_PHOTO_CANCEL_EVENT)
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
        mutedHandler: function() {
          var isMuted = this.isMuted

          this.isMuted = !isMuted
        },
        openDeviceHandler: function(needDeleteStagingData, useQueryString) {
          openDevice(needDeleteStagingData, useQueryString)
        },
        closeDeviceHandler: function() {
          closeDevice()
        },
        realtimePreviewErrorHandler: function() {
          var realtimePreviewImage = this.realtimePreviewImage

          if (!realtimePreviewImage) return

          this.realtimePreviewImage = ''
        }
      }
    })

    if (isDebugging) window.appInstance = appInstance
  }

  // 获取 应用状态
  function getApplicationStatus(needStatus) {
    needStatus = needStatus === true

    if (!appInstance) return needStatus ? { deviceName: deviceName, deviceUsage: deviceUsage } : null

    // 应用数据 $data
    var deviceName = appInstance.deviceName
    var isFullscreen = appInstance.isFullscreen
    var isMuted = appInstance.isMuted

    var cameraLists = appInstance.cameraLists
    var cameraIndex = appInstance.cameraIndex

    var iframeKey = appInstance.iframeKey
    var photoLists = appInstance.photoLists

    var isTakingPhoto = appInstance.isTakingPhoto
    var mediaStream = appInstance.mediaStream
    var realtimePreviewImage = appInstance.realtimePreviewImage

    var needPreview = appInstance.needPreview
    var allowSwitchDevice = appInstance.allowSwitchDevice
    var allowEmptyConfirm = appInstance.allowEmptyConfirm
    var needOperationButton = appInstance.needOperationButton

    // 非响应式数据
    var imageSrcKey = appInstance.imageSrcKey

    // 计算属性
    var canOperate = appInstance.canOperate
    var isImageMode = appInstance.isImageMode
    var isStreamMode = appInstance.isStreamMode
    var isIframeMode = appInstance.isIframeMode
    var isSecureMode = appInstance.isSecureMode
    var iframeSrc = appInstance.iframeSrc
    var cameraCount = appInstance.cameraCount
    var photoCount = appInstance.photoCount
    var canConfirm = appInstance.canConfirm
    var canTakePhoto = appInstance.canTakePhoto
    var hasAudio = appInstance.hasAudio
    var mutedText = appInstance.mutedText
    var fullscreenText = appInstance.fullscreenText

    // 应用状态
    var applicationStatus = {
      deviceName: deviceName,
      deviceUsage: deviceUsage,
      isFullscreen: isFullscreen,
      isMuted: isMuted,
      cameraLists: cameraLists,
      cameraIndex: cameraIndex,
      iframeKey: iframeKey,
      photoLists: photoLists,
      isTakingPhoto: isTakingPhoto,
      mediaStream: mediaStream,
      realtimePreviewImage: realtimePreviewImage,
      needPreview: needPreview,
      allowSwitchDevice: allowSwitchDevice,
      allowEmptyConfirm: allowEmptyConfirm,
      needOperationButton: needOperationButton,
      imageSrcKey: imageSrcKey,
      canOperate: canOperate,
      isImageMode: isImageMode,
      isStreamMode: isStreamMode,
      isIframeMode: isIframeMode,
      isSecureMode: isSecureMode,
      iframeSrc: iframeSrc,
      cameraCount: cameraCount,
      photoCount: photoCount,
      canConfirm: canConfirm,
      canTakePhoto: canTakePhoto,
      hasAudio: hasAudio,
      mutedText: mutedText,
      fullscreenText: fullscreenText
    }

    return applicationStatus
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

        refresh(void 0, true)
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

    var device = getDeviceNameAndAlias(name)

    var alias = device.alias
    var aliasName = device.aliasName
    var validDeviceName = device.validDeviceName
    var isValidAliasName = device.isValidAliasName
    var isValidDeviceName = device.isValidDeviceName

    name = aliasName

    // 存在别名并且已有设备无效时，由外部决定是否刷新
    if (alias && !isValidDeviceName) needRefresh = needRefresh === true

    if (!isValidAliasName) {
      name = validDeviceName

      local.remove(DEVICE_NAME_KEY)

      return updateDeviceName(name, needRefresh)
    }

    handler()

    return deviceName
  }

  // 获取 设备名称及别名
  function getDeviceNameAndAlias(name, needRedirect) {
    name = lodash.toLower(name)
    needRedirect = needRedirect === true

    var alias = DEVICE_NAME_MAP[name]

    var aliasName = alias || name
    var isValidAliasName = DEVICE_NAME_LISTS.includes(aliasName)
    var isValidDeviceName = DEVICE_NAME_LISTS.includes(deviceName)

    if (!IS_SECURE_LINK && needRedirect) {
      if (!isValidAliasName && DEVICE_SECURE_LISTS.includes(aliasName)) forceSecureLink()
      if (!isValidDeviceName && DEVICE_SECURE_LISTS.includes(deviceName)) forceSecureLink()
    }

    var validDeviceName = ''

    if (isValidAliasName) validDeviceName = aliasName
    else if (isValidDeviceName) validDeviceName = deviceName
    else validDeviceName = getDefaultDeviceName()

    return {
      name: name,
      alias: alias,
      aliasName: aliasName,
      validDeviceName: validDeviceName,
      isValidAliasName: isValidAliasName,
      isValidDeviceName: isValidDeviceName
    }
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
      var deviceInformation = getDeviceInformation(useQueryString)

      deviceInformation = lodash.merge({}, deviceInformation, {
        deviceName: deviceName,
        _cache: Date.now()
      })

      updateDeviceInformation(deviceInformation, useQueryString)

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
      deviceName: deviceName,
      deviceUsage: deviceUsage,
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
      imageItem.deviceName = deviceName
      imageItem.deviceUsage = deviceUsage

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

      if (imageItem.base64Image && !imageItem.base64) {
        imageItem.base64 = String(imageItem.base64Image || '').replace(CustomValidator.BASE64_URL_REGEXP, '')
      }

      return fixImageItem(imageItem, needFixImage, needNull, true)
    }

    var _imageItem = { deviceName: deviceName, deviceUsage: deviceUsage }

    if (CustomValidator.LINK_URL_REGEXP.test(imageItem)) {
      _imageItem[imageSrcKey] = imageItem

      return _imageItem
    }

    if (CustomValidator.BASE64_URL_REGEXP.test(imageItem)) {
      _imageItem.base64Image = imageItem
      _imageItem.base64 = imageItem.replace(CustomValidator.BASE64_URL_REGEXP, '')

      return _imageItem
    }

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

    var _stagingData = local.get(DEVICE_STAGING_DATA_KEY, {}) || {}
    var hasStagingData = local.has(DEVICE_STAGING_DATA_KEY)

    var deleteStagingDataPromise = Promise.resolve()

    if (!hasStagingData) deleteStagingDataPromise = deleteStagingData()

    return deleteStagingDataPromise.then(function(result) {
      return db.getItem(DEVICE_STAGING_DATA_KEY).then(function(result) {
        _stagingData = local.get(DEVICE_STAGING_DATA_KEY, {}) || {}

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
  function saveDeviceInformation(needIncludeCache) {
    needIncludeCache = needIncludeCache === true || !isValidAliasName

    var _deviceInformation = lodash.cloneDeep(queryString)

    if (needIncludeCache) _deviceInformation = getDeviceInformation(true)

    _deviceInformation = lodash.merge({}, _deviceInformation, { deviceName: deviceName })

    local.set(deviceName, _deviceInformation)

    // TODO 是否真的需要刷新，有待实践
    // if (!isValidAliasName) refresh(void 0, true)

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
      { cameraIndex: cameraIndex },
      destination,
      source,
      { deviceName: deviceName },
      function(destValue, srcValue, key, dest, src, stack) {
        if (!lodash.isArray(destValue) && !lodash.isArray(srcValue)) return

        return lodash.isFunction(srcValue) ? srcValue : lodash.cloneDeep(srcValue)
      }
    )

    var _cameraIndex = _deviceInformation.cameraIndex
    _cameraIndex = _cameraIndex == null ? '' : String(_cameraIndex)

    _deviceInformation.cameraIndex = _cameraIndex

    deviceInformation = _deviceInformation

    return _deviceInformation
  }

  // 恢复 设备信息
  function restoreDeviceInformation(needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    if (!appInstance) return _deviceInformation

    appInstance.cameraIndex = _deviceInformation.cameraIndex

    return _deviceInformation
  }

  function initializeViewerJs(isForce, app) {
    app = appInstance || app
    isForce = isForce === true

    if (viewerJsInstance instanceof Viewer && !isForce) return viewerJsInstance

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.destroy()

    viewerJsInstance = null

    if (!app) return viewerJsInstance

    var $refs = app.$refs

    if (!$refs) return viewerJsInstance

    var element = $refs.devicePreviewLists

    if (!element) return viewerJsInstance

    viewerJsInstance = new Viewer(element, DEFAULT_VIEWERJS_OPTIONS)

    return viewerJsInstance
  }

  function updateViewerJs() {
    initializeViewerJs()

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.update()
  }

  // 打开 设备
  function openDevice(needDeleteStagingData, useQueryString) {
    return refresh(needDeleteStagingData, useQueryString)
  }

  // 关闭 设备
  function closeDevice() {
    closeCamera()
    updateRealtimePreviewUrl()

    if (!deviceInstance) return

    if (deviceName === DEVICE_NAME_FOR_LONGJOY) {
      if (!lodash.isFunction(deviceInstance.getPreviewURL)) {
        deviceInstance.use()
        deviceInstance.disconnect()
      }
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM) {
      var qWebChannel = HighSpeedCamera.qWebChannel

      qWebChannel.use()
      qWebChannel.disconnect()
    } else if (deviceName === DEVICE_NAME_FOR_USB_DSW) {
      deviceInstance.use()
      deviceInstance.disconnect()
    }

    dealTakePhotoResult(new Error('设备或者服务已关闭，请开启后刷新重试！！！'))

    updateDeviceInstance(null)
  }

  // 统一 摄像头列表
  function unifyCameraLists(cameraLists, isRecursion) {
    isRecursion = isRecursion === true

    var isInvalid = !cameraLists || (!lodash.isString(cameraLists) && !lodash.isArray(cameraLists))

    if (isInvalid && !isRecursion && appInstance) {
      cameraLists = appInstance.cameraLists

      return unifyCameraLists(cameraLists, true)
    }

    cameraLists = lodash.castArray(cameraLists)
      .map(function(item, index) {
        if (item && lodash.isString(item)) return { label: item, value: index }

        return item
      })
      .filter(function(item) {
        return lodash.isPlainObject(item) && !!item.label
      })

    cameraLists.forEach(function(item) {
      item.value = String(item.value)
    })

    cameraLists = lodash.uniqBy(cameraLists, 'value')

    return cameraLists
  }

  //  更新 摄像头列表
  function updateCameraLists(cameraLists, needSwitchCamera) {
    if (!appInstance) return

    var cameraIndex = appInstance.cameraIndex

    cameraLists = unifyCameraLists(cameraLists)

    var camera = cameraLists.find(function(item) {
      return item.value === cameraIndex
    })

    if (!camera) {
      if (deviceName === DEVICE_NAME_FOR_USB) {
        var matches = String(cameraIndex).match(DESKTOP_DEVICE_ID_REGEXP)

        if (matches) {
          camera = cameraLists.find(function(item) {
            return item.value === DESKTOP_VIDEO_DEVICE_ID
          })

          if (cameraIndex !== DESKTOP_VIDEO_DEVICE_ID) camera.deviceId = matches[1] || camera.deviceId
        }
      }

      camera = camera || cameraLists[cameraIndex] || cameraLists[0]
    }

    if (camera) cameraIndex = camera.value

    appInstance.cameraIndex = cameraIndex
    appInstance.cameraLists = cameraLists

    if (needSwitchCamera !== true) return

    debouncedSwitchCamera()
  }

  var debouncedUpdateCameraLists = lodash.debounce(updateCameraLists, 300, { leading: false, trailing: true })

  // 获取 摄像头
  function getCamera(camera, needDefault) {
    camera = camera == null ? true : camera
    needDefault = needDefault === true

    if (camera === true) {
      if (appInstance) camera = appInstance.cameraIndex
      else camera = void 0
    }

    var cameraIndex = camera && camera.value
    cameraIndex = cameraIndex == null ? camera : cameraIndex

    cameraIndex = cameraIndex == null ? cameraIndex : String(cameraIndex)

    var cameraLists = unifyCameraLists()

    var camera = cameraLists.find(function(item) {
      return item.value === cameraIndex
    })

    if (!camera) {
      if (deviceName === DEVICE_NAME_FOR_USB) {
        var matches = String(cameraIndex).match(DESKTOP_DEVICE_ID_REGEXP)

        if (matches) {
          camera = cameraLists.find(function(item) {
            return item.value === DESKTOP_VIDEO_DEVICE_ID
          })

          if (cameraIndex !== DESKTOP_VIDEO_DEVICE_ID) camera.deviceId = matches[1] || camera.deviceId
        }
      }

      camera = camera || cameraLists[cameraIndex] || cameraLists[0]
    }

    if (!needDefault) return camera

    if (!camera) camera = cameraLists[0] || camera

    return camera
  }

  // 更新 实时预览
  function updateRealtimePreviewUrl(realtimePreviewUrl) {
    realtimePreviewUrl = lodash.trim(realtimePreviewUrl) || ''

    if (!appInstance || !lodash.isString(realtimePreviewUrl)) return

    appInstance.realtimePreviewImage = realtimePreviewUrl
  }

  // 更新 视频流
  function updateVideoStream(mediaStream, isRecursion) {
    mediaStream = mediaStream instanceof MediaStream ? mediaStream : null
    isRecursion = isRecursion === true

    if (!appInstance) return

    var $refs = appInstance.$refs

    appInstance.mediaStream = mediaStream

    if (!$refs) return

    var deviceStreamVideo = $refs.deviceStreamVideo

    if (!deviceStreamVideo) {
      if (!isRecursion && lodash.isFunction(appInstance.$nextTick)) {
        appInstance.$nextTick(function() {
          updateVideoStream(mediaStream, true)
        })
      }

      return
    }

    deviceStreamVideo.srcObject = mediaStream

    if (mediaStream) startFaceTrack(deviceStreamVideo)
    else stopFaceTrack()
  }

  // 获取 视频流
  function getVideoStream(camera) {
    camera = getCamera(camera)

    var noDesktop = true

    if (camera) {
      if (camera.value === DEFAULT_VIDEO_DEVICE_ID) camera = true
      else if (camera.value === DESKTOP_VIDEO_DEVICE_ID) {
        noDesktop = false

        if (camera.deviceId === DESKTOP_VIDEO_DEVICE_ID) camera = true
        else camera = { deviceId: camera.deviceId }
      }
    }

    return GetAvailableMedia.getAvailableMedia({ video: camera, audio: hasAudio }, noDesktop).then(function(mediaStream) {
      updateVideoStream(mediaStream)

      return mediaStream
    })
  }

  // 打开 摄像头
  function openCamera(needSwitchCamera) {
    if (DEVICE_IFRAME_LISTS.includes(deviceName)) {
      handshakeCallGet('refresh', true)

      return true
    }

    if (deviceName === DEVICE_NAME_FOR_USB) {
      getVideoStream()

      return true
    }

    if (!deviceInstance) return false

    var realtimePreviewUrl = ''

    if (deviceName === DEVICE_NAME_FOR_LONGJOY) {
      if (lodash.isFunction(deviceInstance.getPreviewURL)) {
        realtimePreviewUrl = deviceInstance.getPreviewURL()

        updateRealtimePreviewUrl(realtimePreviewUrl)
      } else deviceInstance.getHSCPreviewURL()
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM) {
      deviceInstance.openDevice()
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM_DOMESTIC) {
      deviceInstance.getCameraPreviewURL().then(function(result) {
        if (lodash.isFunction(result)) {
          result(updateRealtimePreviewUrl)

          return
        }

        realtimePreviewUrl = result

        updateRealtimePreviewUrl(realtimePreviewUrl)
      })
    } else if (deviceName === DEVICE_NAME_FOR_USB_DSW) {
      deviceInstance.openCamera()
    }

    if (needSwitchCamera === false) return true

    debouncedSwitchCamera()

    return true
  }

  // 切换 摄像头
  function switchCamera(camera) {
    if (DEVICE_IFRAME_LISTS.includes(deviceName)) {
      handshakeCallGet('refresh')

      return true
    }

    if (deviceName === DEVICE_NAME_FOR_USB) {
      closeCamera(camera)
      getVideoStream(camera)

      return true
    }

    if (!deviceInstance) return false

    camera = getCamera(camera)

    if (!camera) return false

    var cameraIndex = camera.value

    if (appInstance) appInstance.cameraIndex = cameraIndex

    var realtimePreviewUrl = ''

    updateRealtimePreviewUrl()

    if (deviceName === DEVICE_NAME_FOR_LONGJOY) {
      cameraIndex = +cameraIndex
      cameraIndex = lodash.isNil(cameraIndex) ? void 0 : cameraIndex

      if (lodash.isFunction(deviceInstance.getPreviewURL)) {
        realtimePreviewUrl = deviceInstance.getPreviewURL(cameraIndex)

        updateRealtimePreviewUrl(realtimePreviewUrl)
      } else deviceInstance.getHSCPreviewURL(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM) {
      deviceInstance.switchCamera(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM_DOMESTIC) {
      deviceInstance.getCameraPreviewURL(cameraIndex).then(function(result) {
        if (lodash.isFunction(result)) {
          result(updateRealtimePreviewUrl)

          return
        }

        realtimePreviewUrl = result

        updateRealtimePreviewUrl(realtimePreviewUrl)
      })
    } else if (deviceName === DEVICE_NAME_FOR_USB_DSW) {
      deviceInstance.switchCamera(cameraIndex)
    }

    return true
  }

  var debouncedSwitchCamera = lodash.debounce(switchCamera, 300, { leading: false, trailing: true })

  // 关闭 摄像头
  function closeCamera(camera) {
    if (DEVICE_IFRAME_LISTS.includes(deviceName)) {
      handshakeCallGet('stop')

      return true
    }

    if (deviceName === DEVICE_NAME_FOR_USB) {
      if (appInstance) GetAvailableMedia.stopMediaStreamTrack(appInstance.mediaStream)

      updateVideoStream()

      return true
    }

    if (!deviceInstance) return false

    camera = getCamera(camera)

    if (!camera) return false

    var cameraIndex = camera.value

    updateRealtimePreviewUrl()

    if (deviceName === DEVICE_NAME_FOR_LONGJOY) {
      cameraIndex = +cameraIndex
      cameraIndex = lodash.isNil(cameraIndex) ? void 0 : cameraIndex

      if (lodash.isFunction(deviceInstance.closeCamera)) deviceInstance.closeCamera(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM) {
      deviceInstance.closeDevice(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM_DOMESTIC) {
      deviceInstance.closeCamera(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_USB_DSW) {
      deviceInstance.closeCamera(cameraIndex)
    }

    return true
  }

  // 拍照
  function takePhoto(needAppendToPhotoLists) {
    needAppendToPhotoLists = needAppendToPhotoLists === true

    if (appInstance && !appInstance.canTakePhoto) {
      return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者拍摄数量已达上线！！！'))
    }

    dealTakePhotoResult.needAppendToPhotoLists = needAppendToPhotoLists

    if (DEVICE_IFRAME_LISTS.includes(deviceName)) {
      return takePhotoHandler(handshakeCallGet('snapshot'))
    }

    if (deviceName === DEVICE_NAME_FOR_USB) {
      var deviceStreamVideo = null

      if (appInstance && appInstance.$refs) deviceStreamVideo = appInstance.$refs.deviceStreamVideo

      return takePhotoHandler(GetAvailableMedia.snapshot(deviceStreamVideo))
    }

    if (!deviceInstance) {
      delete dealTakePhotoResult.needAppendToPhotoLists

      return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))
    }

    var cameraIndex = void 0
    var realtimePreviewImage = void 0

    if (appInstance) {
      cameraIndex = appInstance.cameraIndex
      realtimePreviewImage = appInstance.realtimePreviewImage
    }

    var camera = getCamera()

    if (!camera) {
      delete dealTakePhotoResult.needAppendToPhotoLists

      return Promise.reject(new Error('拍摄画面不存在，请切换后重试！！！'))
    }

    if (appInstance) appInstance.isTakingPhoto = true

    if (deviceName === DEVICE_NAME_FOR_LONGJOY) {
      cameraIndex = +cameraIndex
      cameraIndex = lodash.isNil(cameraIndex) ? void 0 : cameraIndex

      if (lodash.isFunction(deviceInstance.getPreviewURL)) {
        return takePhotoHandler(CanvasFamily.getImageBlobCanvas(realtimePreviewImage))
      } else deviceInstance.takePhoto(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM) {
      deviceInstance.takePhoto(cameraIndex)
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM_DOMESTIC) {
      cameraIndex = +cameraIndex
      cameraIndex = lodash.isNil(cameraIndex) ? void 0 : cameraIndex

      return takePhotoHandler(deviceInstance.takePhoto(cameraIndex))
    } else if (deviceName === DEVICE_NAME_FOR_USB_DSW) {
      var takePhotoResult = dealTakePhotoResult(deviceInstance.cameraBase64)

      if (takePhotoResult instanceof Error) return Promise.reject(takePhotoResult)
      else if (takePhotoResult) return Promise.resolve(takePhotoResult)

      return Promise.reject(new Error('获取拍照图片失败！！！'))
    }

    return new Promise(function(resolve, reject) {
      dealTakePhotoResult.reject = reject
      dealTakePhotoResult.resolve = resolve

      dealTakePhotoResult.timerId = setTimeout(function(e) {
        if (!dealTakePhotoResult.timerId) return

        dealTakePhotoResult.timerId = 0

        dealTakePhotoResult(new Error('拍照超时！！！'))
      }, 3000)
    })
  }

  function takePhotoHandler(takePhotoPromise) {
    if (appInstance) appInstance.isTakingPhoto = true

    if (!takePhotoPromise || !lodash.isFunction(takePhotoPromise.then) || !lodash.isFunction(takePhotoPromise.finally)) {
      takePhotoPromise = Promise.reject(new Error('请传入合法拍照 承诺！！！'))
    }

    return takePhotoPromise
      .then(function(result) {
        if (result) {
          delete result.canvas
          delete result.context
        }

        dealTakePhotoResult(result)

        return result
      })
      .finally(function() {
        if (appInstance) appInstance.isTakingPhoto = false

        delete dealTakePhotoResult.needAppendToPhotoLists
      })
  }

  // 处理 拍照结果，仅返回 null 或者 真实有效的拍照结果
  function dealTakePhotoResult(takePhotoResult) {
    var result = takePhotoResult

    var reject = dealTakePhotoResult.reject
    var resolve = dealTakePhotoResult.resolve

    var timerId = dealTakePhotoResult.timerId
    var isTimeout = timerId === 0 || result instanceof Error
    var needAppendToPhotoLists = dealTakePhotoResult.needAppendToPhotoLists === true

    delete dealTakePhotoResult.reject
    delete dealTakePhotoResult.resolve
    delete dealTakePhotoResult.timerId
    delete dealTakePhotoResult.needAppendToPhotoLists

    clearTimeout(timerId)

    if (!lodash.isFunction(reject)) reject = lodash.noop
    if (!lodash.isFunction(resolve)) resolve = lodash.noop

    if (appInstance) appInstance.isTakingPhoto = false

    takePhotoResult = fixImageItem(takePhotoResult)

    if (isTimeout || !takePhotoResult) {
      if (isTimeout && !(result instanceof Error)) result = new Error('拍照失败！！！')

      reject(result)

      return takePhotoResult
    }

    takePhotoResult.deviceName = deviceName
    takePhotoResult.deviceUsage = deviceUsage

    resolve(takePhotoResult)
    handshakeModelEmit(TAKE_PHOTO_EVENT, takePhotoResult)

    if (!appInstance || !needAppendToPhotoLists) return takePhotoResult

    var photoLists = appInstance.photoLists

    if (needPreview) {
      photoLists = fixImageLists(photoLists)

      photoLists.unshift(takePhotoResult)
    } else photoLists = [takePhotoResult]

    appInstance.photoLists = photoLists

    return takePhotoResult
  }

  // 初始化 设备
  function initializeDevice() {
    updateDeviceName()

    var _deviceName = void 0
    var _deviceInstance = null

    var deviceNameLists = []

    var CONSTANT = {}
    var DEVICE_NAME_MAP = {}

    if (deviceName === DEVICE_NAME_FOR_LONGJOY) {
      _deviceInstance = new KodaCameraService.Koda(devicePort, deviceIp)

      var cameraServiceInstance = new KodaCameraService.CameraService(devicePort, deviceIp)

      if (_deviceInstance) {
        _deviceInstance.use(function(context, next) {
          var data = context.data || {}
          var action = context.action
          var errorCode = context.errorCode
          var messageType = context.messageType

          var url = data.url
          var base64 = data.base64

          var isSuccess = errorCode === KodaCameraService.SUCCESS_CODE

          if (messageType === KodaCameraService.MESSAGE_TYPE_OPEN) updateDeviceInstance(_deviceInstance)

          if (!deviceInstance) return

          if (messageType === KodaCameraService.MESSAGE_TYPE_CLOSE || messageType === KodaCameraService.MESSAGE_TYPE_FAILURE) {
            closeDevice()

            _deviceInstance = null

            return
          }

          if (!isSuccess) return

          if (action === KodaCameraService.HSC_PREVIEW) {
            updateRealtimePreviewUrl(url)
          } else if (action === KodaCameraService.HSC_TAKE_PHOTO) {
            var base64Image = base64

            base64 = String(base64 || '').replace(CustomValidator.BASE64_URL_REGEXP, '')

            var result = { base64: base64, base64Image: base64Image }

            dealTakePhotoResult(result)
          }
        })
      } else _deviceInstance = cameraServiceInstance

      cameraServiceInstance.getDeviceStatus(true)
        .catch(function(error) {
          var code = error && error.code

          if (code !== 'ERR_NETWORK') return null

          closeDevice()

          _deviceInstance = null

          return Promise.reject(error)
        })
        .then(function(deviceNameLists) {
          updateDeviceInstance(_deviceInstance)

          if (deviceNameLists === null) return

          updateCameraLists(deviceNameLists, true)

          openCamera()
        })
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM) {
      var qWebChannel = HighSpeedCamera.qWebChannel

      var DEVICE_TYPE_SUB = HighSpeedCamera.DEVICE_TYPE_ENUM.SUB
      var DEVICE_TYPE_MAIN = HighSpeedCamera.DEVICE_TYPE_ENUM.MAIN

      _deviceInstance = HighSpeedCamera.highSpeedCameraFactory({
        connectPC: [[true, false], connectPC],
        connectServerInfo: connectServerInfo
      })

      qWebChannel.use(function(context, next) {
        var messageType = context.messageType

        if (messageType !== HighSpeedCamera.MESSAGE_TYPE_CLOSE && messageType !== HighSpeedCamera.MESSAGE_TYPE_FAILURE) return

        closeDevice()
      })

      function connectPC(base64, type, deviceType) {
        if (type === HighSpeedCamera.CAMERA_KEY) {
          updateRealtimePreviewUrl(base64)

          // if (deviceType === DEVICE_TYPE_MAIN) updateRealtimePreviewUrl(base64)
          // else if (deviceType === DEVICE_TYPE_SUB) updateRealtimePreviewUrl(base64)
        } else if (type === HighSpeedCamera.PHOTO_KEY) {
          dealTakePhotoResult(base64)

          // if (deviceType === DEVICE_TYPE_MAIN) dealTakePhotoResult(base64)
          // else if (deviceType === DEVICE_TYPE_SUB) dealTakePhotoResult(base64)
        }
      }

      function connectServerInfo(message, type, prefix) {
        var label = ''

        if (type === HighSpeedCamera.FILE_BASE64_KEY) {
          // TODO `${prefix}${message}`
        } else if (type === HighSpeedCamera.MAIN_DEVICE_NAME_KEY) {
          label = message + '::' + DEVICE_TYPE_MAIN

          deviceNameLists.push({ label: '文档 ' + label, value: label })

          debouncedUpdateCameraLists(deviceNameLists, true)
        } else if (type === HighSpeedCamera.SUB_DEVICE_NAME_KEY) {
          label = message + '::' + DEVICE_TYPE_SUB

          deviceNameLists.push({ label: '人像 ' + label, value: label })

          debouncedUpdateCameraLists(deviceNameLists, true)
        }
      }

      qWebChannel.checkReady()
        .then(function(isConnected) {
          if (!isConnected) {
            closeDevice()

            _deviceInstance = null

            return
          }

          updateDeviceInstance(_deviceInstance)

          openCamera()
        })
        .catch(function(error) {
          closeDevice()

          _deviceInstance = null

          return Promise.reject(error)
        })
    } else if (deviceName === DEVICE_NAME_FOR_ELOAM_DOMESTIC) {
      if (isForceWindows && devicePort == null) devicePort = isForceWindows

      DEVICE_NAME_MAP = HighSpeedCamera.DEVICE_NAME_MAP

      _deviceName = DEVICE_NAME_MAP.ELOAM

      _deviceInstance = HighSpeedCamera.getHighSpeedCameraInstanceByDeviceName(_deviceName, deviceIp, devicePort)

      CONSTANT = _deviceInstance.CONSTANT

      if (deviceName === DEVICE_NAME_FOR_ELOAM_DOMESTIC) {
        _deviceInstance.getDeviceStatus(true)
          .catch(function(error) {
            var code = error && error.code

            if (code !== 'ERR_NETWORK') return null

            closeDevice()

            _deviceInstance = null

            return Promise.reject(error)
          })
          .then(function(deviceNameLists) {
            updateDeviceInstance(_deviceInstance)

            if (deviceNameLists === null) return

            updateCameraLists(deviceNameLists, true)

            openCamera()
          })
      }
    } else if (deviceName === DEVICE_NAME_FOR_USB_DSW) {
      _deviceInstance = new HardwareIntegration.HardwareIntegrationTool(devicePort, deviceIp)

      _deviceInstance.use(function(context, next) {
        var result = context.data || {}
        var errorCode = context.errorCode
        var messageType = context.messageType

        var data = result.data
        var type = result.type
        var method = result.method

        var isSuccess = errorCode === HardwareIntegration.SUCCESS_CODE

        if (messageType === HardwareIntegration.MESSAGE_TYPE_OPEN) {
          updateDeviceInstance(_deviceInstance)

          openCamera()
        }

        if (!deviceInstance) return

        if (messageType === HardwareIntegration.MESSAGE_TYPE_CLOSE || messageType === HardwareIntegration.MESSAGE_TYPE_FAILURE) {
          closeDevice()

          _deviceInstance = null

          return
        }

        if (type !== HardwareIntegration.CAMERA_TYPE) return

        if (method === HardwareIntegration.CAMERA_CAMERAING) {
          var base64 = deviceInstance.cameraBase64

          updateRealtimePreviewUrl(base64)
        } else if (method === HardwareIntegration.CAMERA_GET_LISTS) {
          deviceNameLists = isSuccess && data && lodash.isArray(data.lists) ? data.lists : []

          deviceNameLists = deviceNameLists.map(function(item) {
            var label = item.name

            return lodash.merge({}, item, { label: label, value: label })
          })

          updateCameraLists(deviceNameLists, true)
        }
      })
    } else if (deviceName === DEVICE_NAME_FOR_USB) {
      GetAvailableMedia.getDeviceLists(true, true).then(function(mediaDeviceInfoLists) {
        mediaDeviceInfoLists.forEach(function(item) {
          item.value = item.deviceId
        })

        deviceNameLists = DEFAULT_VIDEO_SOURCE_LISTS.concat(mediaDeviceInfoLists)

        updateCameraLists(deviceNameLists, true)
      })
    } else _deviceInstance = null

    // updateDeviceInstance(_deviceInstance)
  }

  // 更新 设备实例
  function updateDeviceInstance(clientInstance) {
    if (clientInstance === void 0) clientInstance = deviceInstance
    else if (!lodash.isObjectLike(clientInstance)) clientInstance = null

    deviceInstance = clientInstance

    if (appInstance) appInstance.random = Date.now()

    if (isDebugging) window.deviceInstance = deviceInstance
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
      isUniqueRequest: false,
      data: data
    })
  }
  // 接口定义 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.takePhoto = takePhoto
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  DSW_HANDSHAKE_MODEL.getImageLists = getImageLists
  DSW_HANDSHAKE_MODEL.setImageLists = setImageLists
  DSW_HANDSHAKE_MODEL.clearImageLists = clearImageLists
  DSW_HANDSHAKE_MODEL.deleteImageItem = deleteImageItem
  DSW_HANDSHAKE_MODEL.getApplicationStatus = getApplicationStatus
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  DSW_HANDSHAKE_MODEL.openDevice = openDevice
  DSW_HANDSHAKE_MODEL.closeDevice = closeDevice
  DSW_HANDSHAKE_MODEL.openCamera = openCamera
  DSW_HANDSHAKE_MODEL.switchCamera = switchCamera
  DSW_HANDSHAKE_MODEL.debouncedSwitchCamera = debouncedSwitchCamera
  DSW_HANDSHAKE_MODEL.closeCamera = closeCamera
  // postmate-iframe end
})
