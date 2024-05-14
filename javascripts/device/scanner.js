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
  var DEVICE_NAMESPACE = 'scanner'
  var DEVICE_NAME_KEY = 'device-name'
  var DEVICE_INFORMATION_KEY = 'device-information'
  var DEVICE_STAGING_DATA_KEY = 'device-staging-data'
  var DEVICE_STAGING_DATA_DURATION = 60

  var SCAN_RESULT_EVENT = 'scan-result'
  var SCAN_CANCEL_EVENT = 'scan-cancel'
  var SCAN_CONFIRM_EVENT = 'scan-confirm'
  var SCAN_STARTED_EVENT = 'scan-started'
  var SCAN_FAILURE_EVENT = 'scan-failure'
  var SCAN_FINISHED_EVENT = 'scan-finished'
  var SCAN_UPLOADED_EVENT = 'scan-uploaded'
  var SCAN_UPLOAD_FAILURE_EVENT = 'scan-upload-failure'
  var SCAN_UPLOAD_FINISHED_EVENT = 'scan-upload-finished'

  var DEVICE_NAME_FOR_ZITU = 'zitu' // 紫图扫描仪
  var DEVICE_NAME_FOR_YINGYUAN = 'yingyuan' // 影源扫描仪
  var DEVICE_NAME_FOR_FUJITSU_DSW = 'fujitsu-dsw' // 基于 DSW 硬件集成服务的 富士通扫描仪
  var DEVICE_NAME_FOR_FUJITSU_7140 = 'fujitsu-7140' // 外包封装的 富士通扫描仪

  var DEFAULT_DEVICE_NAME = DEVICE_NAME_FOR_ZITU

  var DEVICE_OPTIONS = [
    { label: '紫图扫描仪', value: DEVICE_NAME_FOR_ZITU },
    { label: '影源扫描仪', value: DEVICE_NAME_FOR_YINGYUAN },
    { label: '富士通扫描仪-DSW 硬件服务', value: DEVICE_NAME_FOR_FUJITSU_DSW },
    { label: '富士通扫描仪-fstscan.dsw', value: DEVICE_NAME_FOR_FUJITSU_7140 }
  ]

  var DEVICE_NAME_MAP = {}

  var DEVICE_NAME_LISTS = [
    DEVICE_NAME_FOR_ZITU,
    DEVICE_NAME_FOR_YINGYUAN,
    DEVICE_NAME_FOR_FUJITSU_DSW,
    DEVICE_NAME_FOR_FUJITSU_7140
  ]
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

  var device = getDeviceNameAndAlias(deviceName)
  var isValidAliasName = device.isValidAliasName
  var isValidDeviceName = device.isValidDeviceName

  var deviceIp = queryString.deviceIp || void 0
  var devicePort = queryString.devicePort || void 0

  if (!CustomValidator.IP_REGEXP.test(deviceIp) && lodash.toLower(deviceIp) !== 'localhost') deviceIp = void 0

  devicePort = CustomValidator.checkPort(devicePort, false) ? +devicePort : void 0

  var licence = queryString.licence || 'gE/rN4vZATMg49y/OCFlZA=='
  var scanInformation = queryString.scanInformation

  scanInformation = fixScanInformation(scanInformation)

  var usePLimit = queryString.usePLimit != null && !FALSITY_REGEXP.test(queryString.usePLimit)
  var maxRetryCount = +queryString.maxRetryCount
  var maxConcurrencyCount = +queryString.maxConcurrencyCount || 5

  if (maxRetryCount !== 0) maxRetryCount = Number.parseInt(maxRetryCount, 10) || 3
  maxRetryCount = Math.max(maxRetryCount, 0)

  maxConcurrencyCount = Number.parseInt(maxConcurrencyCount, 10) || 5
  maxConcurrencyCount = Math.max(maxConcurrencyCount, 1)
  maxConcurrencyCount = Math.min(maxConcurrencyCount, 8)

  var uploadUrl = queryString.uploadUrl || '/device-scanner-api/uploadBase64'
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

  var fullscreen = queryString.fullscreen != null && !FALSITY_REGEXP.test(queryString.fullscreen)
  var consolelog = queryString.consolelog != null && !FALSITY_REGEXP.test(queryString.consolelog)
  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  var needCheckVisibilityChange = queryString.needCheckVisibilityChange != null && !FALSITY_REGEXP.test(queryString.needCheckVisibilityChange)

  var pLimit = PLimit.pLimitFactory(maxConcurrencyCount)
  var pQueue = PLimit.pQueueFactory(maxConcurrencyCount)

  pQueue.on('idle', function() {
    console.log('The queue is idle.  Size: ' + pQueue.size + '  Pending: ' + pQueue.pending)

    // handshakeModelEmit(SCAN_UPLOAD_FINISHED_EVENT)
  })

  var concurrencyCache = {}
  var concurrencyCount = 0
  var latestConcurrencyIndex = 0
  var finishedConcurrencyIndex = 0

  var handshake = null
  var appInstance = null
  var deviceInstance = null
  var viewerJsInstance = null

  var isFinished = false
  var hasDirtyData = false

  var stagingData = { scanInformation: scanInformation }
  var deviceInformation = {}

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

      if (!deviceInstance || (!lodash.get(appInstance, 'isScanning') && !lodash.get(appInstance, 'isUploading'))) {
        return false
      }
    })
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

          isScanning: false,
          isScanFailure: false,
          isScanFinished: false,
          isUploading: false,
          scannedCount: 0,
          scanningTotal: 0,
          uploadedCount: 0,
          uploadedLists: [],
          latestThumbPath: '',
          latestScannedLists: [],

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
        hasScanContent: function() {
          var scannedCount = this.scannedCount
          var scanningTotal = this.scanningTotal

          return !!scannedCount || !!scanningTotal
        },
        canConfirm: function() {
          var hasScanContent = this.hasScanContent
          var allowEmptyConfirm = this.allowEmptyConfirm

          return hasScanContent || allowEmptyConfirm
        },
        canScan: function() {
          var canOperate = this.canOperate
          var isScanning = this.isScanning

          return canOperate && !isScanning
        },
        scanText: function() {
          var isScanning = this.isScanning
          var isScanFailure = this.isScanFailure
          var isScanFinished = this.isScanFinished

          var scanText = '开始扫描'

          if (isScanning) scanText = '扫描中……'
          else if (isScanFailure) scanText = '重新扫描'
          else if (isScanFinished) scanText = '继续扫描'

          return scanText
        },
        scanType: function() {
          var isScanning = this.isScanning
          var isScanFailure = this.isScanFailure

          var scanType = 'primary'

          if (isScanning) scanType = 'success'
          else if (isScanFailure) scanType = 'danger'

          return scanType
        },
        scanInformation: function() {
          var scannedCount = this.scannedCount
          var scanningTotal = this.scanningTotal
          var uploadedCount = this.uploadedCount
          var uploadedLists = this.uploadedLists
          var latestThumbPath = this.latestThumbPath
          var latestScannedLists = this.latestScannedLists

          return {
            scannedCount: scannedCount,
            scanningTotal: scanningTotal,
            uploadedCount: uploadedCount,
            uploadedLists: uploadedLists,
            latestThumbPath: latestThumbPath,
            latestScannedLists: latestScannedLists
          }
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
        isScanning: function(val, oldVal) {
          if (!lodash.isBoolean(val)) {
            this.isScanning = !!val

            return
          }

          fixScanStatus()

          if (!val) dealConcurrencyCache
        },
        isScanFailure: function(val, oldVal) {
          if (!lodash.isBoolean(val)) {
            this.isScanFailure = !!val

            return
          }

          fixScanStatus()
        },
        isScanFinished: function(val, oldVal) {
          if (!lodash.isBoolean(val)) {
            this.isScanFinished = !!val

            return
          }

          fixScanStatus()
        },
        isUploading: function(val, oldVal) {
          this.isUploading = needUpload && !!val
        },
        scanInformation: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            isFinished = false
            hasDirtyData = true

            stagingCurrentData({ scanInformation: val })
          }
        }
      },
      created: function() {
        this.DEVICE_OPTIONS = DEVICE_OPTIONS
      },
      mounted: function() {
        initializeViewerJs(void 0, this)
      },
      methods: {
        commandHandler: function() {},
        startScanHandler: function() {
          startScan()
        },
        confirmHandler: function(needReset) {
          emitScanInformation(needReset)
        },
        cancelHandler: function() {
          handshakeModelEmit(SCAN_CANCEL_EVENT)
        },
        refreshHandler: function(needDeleteStagingData, useQueryString) {
          refresh(needDeleteStagingData, useQueryString)
        },
        fullscreenHandler: function() {
          fullScreen()
        }
      }
    })

    if (isDebugging) window.appInstance = appInstance
  }

  // 获取 应用状态
  function getApplicationStatus(needStatus) {
    needStatus = needStatus === true

    if (!appInstance) return needStatus ? { deviceUsage: deviceUsage } : null

    // 应用数据 $data
    var deviceName = appInstance.deviceName
    var isFullscreen = appInstance.isFullscreen

    var isScanning = appInstance.isScanning
    var isScanFailure = appInstance.isScanFailure
    var isScanFinished = appInstance.isScanFinished
    var isUploading = appInstance.isUploading
    var scannedCount = appInstance.scannedCount
    var scanningTotal = appInstance.scanningTotal
    var uploadedCount = appInstance.uploadedCount
    var uploadedLists = appInstance.uploadedLists
    var latestThumbPath = appInstance.latestThumbPath
    var latestScannedLists = appInstance.latestScannedLists

    var needPreview = appInstance.needPreview
    var allowSwitchDevice = appInstance.allowSwitchDevice
    var allowEmptyConfirm = appInstance.allowEmptyConfirm
    var needOperationButton = appInstance.needOperationButton

    // 计算属性
    var canOperate = appInstance.canOperate
    var hasScanContent = appInstance.hasScanContent
    var canConfirm = appInstance.canConfirm
    var canScan = appInstance.canScan
    var scanText = appInstance.scanText
    var scanType = appInstance.scanType
    var scanResult = appInstance.scanResult
    var fullscreenText = appInstance.fullscreenText

    // 应用状态
    var applicationStatus = {
      deviceUsage: deviceUsage,
      deviceName: deviceName,
      isFullscreen: isFullscreen,
      isScanning: isScanning,
      isScanFailure: isScanFailure,
      isScanFinished: isScanFinished,
      isUploading: isUploading,
      scannedCount: scannedCount,
      scanningTotal: scanningTotal,
      uploadedCount: uploadedCount,
      uploadedLists: uploadedLists,
      latestThumbPath: latestThumbPath,
      latestScannedLists: latestScannedLists,
      needPreview: needPreview,
      allowSwitchDevice: allowSwitchDevice,
      allowEmptyConfirm: allowEmptyConfirm,
      needOperationButton: needOperationButton,
      canOperate: canOperate,
      hasScanContent: hasScanContent,
      canConfirm: canConfirm,
      canScan: canScan,
      scanText: scanText,
      scanType: scanType,
      scanResult: scanResult,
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
  function getDeviceNameAndAlias(name) {
    name = lodash.toLower(name)

    var alias = DEVICE_NAME_MAP[name]

    var aliasName = alias || name
    var isValidAliasName = DEVICE_NAME_LISTS.includes(aliasName)
    var isValidDeviceName = DEVICE_NAME_LISTS.includes(deviceName)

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

  // 获取 扫描信息
  function getScanInformation(needReset, needDeleteStagingData) {
    needReset = needReset === true
    needDeleteStagingData = needDeleteStagingData !== false

    var scanInformation = {}

    if (appInstance) {
      scanInformation = appInstance.scanInformation

      if (needReset) resetScanStatus(null)
    }

    scanInformation = fixScanInformation(scanInformation)

    var result = {
      deviceUsage: deviceUsage,
      scanInformation: scanInformation
    }

    handshakeModelEmit(SCAN_CONFIRM_EVENT, result)

    if (needDeleteStagingData) {
      isFinished = true
      hasDirtyData = false

      deleteStagingData()
    }

    return result
  }

  function emitScanInformation(needReset, needDeleteStagingData) {
    return getScanInformation(needReset, needDeleteStagingData)
  }

  // 设置 扫描信息
  function setScanInformation(scanInformation) {
    scanInformation = fixScanInformation(scanInformation)

    stagingCurrentData({ scanInformation: scanInformation })

    if (!appInstance) return

    appInstance.scannedCount = scanInformation.scannedCount
    appInstance.uploadedCount = scanInformation.uploadedCount
    appInstance.scanningTotal = scanInformation.scanningTotal
    appInstance.latestThumbPath = scanInformation.latestThumbPath
    appInstance.latestScannedLists = scanInformation.latestScannedLists
  }

  // 开始扫描 状态
  function startScanStatus(isScanning) {
    if (!appInstance) return

    isScanning = isScanning !== false

    appInstance.isScanning = isScanning
    appInstance.isScanFailure = false
    appInstance.isScanFinished = false
  }

  // 扫描成功 状态
  function scanSuccessStatus() {
    if (!appInstance) return

    appInstance.isScanning = false
    appInstance.isScanFailure = false
    appInstance.isScanFinished = true
  }

  // 扫描失败 状态
  function scanFailureStatus() {
    if (!appInstance) return

    appInstance.isScanning = false
    appInstance.isScanFailure = true
    appInstance.isScanFinished = false
  }

  // 重置 扫描状态
  function resetScanStatus(isScanning) {
    if (!appInstance) return

    if (isScanning !== null) {
      isScanning = isScanning === true

      appInstance.isScanning = isScanning
      appInstance.isScanFailure = false
      appInstance.isScanFinished = false
    }

    appInstance.scannedCount = 0
    appInstance.uploadedCount = 0
    appInstance.scanningTotal = 0
    appInstance.latestThumbPath = ''
    appInstance.latestScannedLists = []
  }

  // 设置 扫描数量
  function setScannedCount(scannedCount) {
    return updateCount(scannedCount, false, 'scannedCount')
  }

  // 更新 扫描数量
  function updateScannedCount(deltaCount) {
    return updateCount(deltaCount, 'scannedCount')
  }

  // 设置 扫描总数
  function setScanningTotal(scanningTotal) {
    return updateCount(scanningTotal, false, 'scanningTotal')
  }

  // 更新 扫描总数
  function updateScanningTotal(deltaCount) {
    return updateCount(deltaCount, 'scanningTotal')
  }

  // 设置 上传数量
  function setUploadedCount(uploadedCount) {
    return updateCount(uploadedCount, false, 'uploadedCount')
  }

  // 更新 上传数量
  function updateUploadedCount(deltaCount) {
    return updateCount(deltaCount, 'uploadedCount')
  }

  // 更新 数量
  function updateCount(deltaCount, isUpdate, field) {
    if (lodash.isString(isUpdate)) {
      field = isUpdate
      isUpdate = void 0
    }

    isUpdate = isUpdate !== false

    var count = 0

    if (isUpdate) {
      if (deltaCount == null) deltaCount = 1

      deltaCount = Number.parseInt(deltaCount, 10) || 0

      count = lodash.get(appInstance, field, 0)
    } else {
      if (deltaCount == null) deltaCount = lodash.get(appInstance, field, 0)

      count = deltaCount

      deltaCount = 0
    }

    count = Number.parseInt(count, 10) || 0
    count = Math.max(count, 0)

    count += deltaCount
    count = Math.max(count, 0)

    if (lodash.has(appInstance, field)) appInstance[field] = count

    return count
  }

  // 修正 扫描状态
  function fixScanStatus() {
    if (!appInstance) return

    var isScanning = appInstance.isScanning
    var isScanFailure = appInstance.isScanFailure
    var isScanFinished = appInstance.isScanFinished

    var statusLists = [isScanning, isScanFailure, isScanFinished]

    statusLists = statusLists.filter(function(item) {
      return !!item
    })

    if (statusLists.length < 2) {
      if (isScanFailure) debounceHandshakeModelEmit(SCAN_FAILURE_EVENT)
      else if (isScanning) debounceHandshakeModelEmit(SCAN_STARTED_EVENT)
      else if (isScanFinished) debounceHandshakeModelEmit(SCAN_FINISHED_EVENT)

      return
    }

    if (isScanFailure) scanFailureStatus()
    else if (isScanning) startScanStatus()
    else if (isScanFinished) scanSuccessStatus()
  }

  // 修正 扫描结果
  function fixScanResult(scanResult, needScanResult) {
    needScanResult = needScanResult !== false

    if (lodash.isString(scanResult)) scanResult = { base64Image: scanResult }
    else if (!lodash.isPlainObject(scanResult)) scanResult = {}

    var base64 = scanResult.base64
    var filename = scanResult.filename || scanResult.imageName
    var base64Image = scanResult.base64Image || scanResult.image || scanResult.base64

    base64 = String(base64Image || '').replace(CustomValidator.BASE64_URL_REGEXP, '')

    if (base64) {
      if (!CustomValidator.BASE64_URL_REGEXP.test(base64Image)) {
        base64Image = 'data:image/jpg;base64,' + base64
      }

      if (!filename) filename = nanoid() + '.jpg'
      else if (!/\.[a-z]{3,5}$/i.test(filename)) filename += '.jpg'

      scanResult = { base64: base64, filename: filename, base64Image: base64Image }
    } else scanResult = {}

    if (!lodash.isEmpty(scanResult)) {
      scanResult.deviceUsage = deviceUsage

      return scanResult
    }

    return needScanResult ? scanResult : null
  }

  // 修正 扫描信息
  function fixScanInformation(scanInformation, needScanInformation) {
    needScanInformation = needScanInformation !== false

    if (!lodash.isPlainObject(scanInformation)) scanInformation = {}

    if (!needScanInformation && (!lodash.has(scanInformation, 'scannedCount') || !lodash.has(scanInformation, 'uploadedCount'))) {
      return {}
    }

    var scannedCount = scanInformation.scannedCount
    var uploadedCount = scanInformation.uploadedCount
    var scanningTotal = scanInformation.scanningTotal
    var latestThumbPath = scanInformation.latestThumbPath
    var latestScannedLists = scanInformation.latestScannedLists

    scannedCount = Number.parseInt(scannedCount, 10) || 0
    scannedCount = Math.max(scannedCount, 0)

    uploadedCount = Number.parseInt(uploadedCount, 10) || 0
    uploadedCount = Math.max(uploadedCount, 0)

    scanningTotal = Number.parseInt(scanningTotal, 10) || 0
    scanningTotal = Math.max(scanningTotal, 0)

    if (!lodash.isString(latestThumbPath)) latestThumbPath = ''

    if (!lodash.isArray(latestScannedLists)) latestScannedLists = []

    scanInformation.scannedCount = scannedCount
    scanInformation.uploadedCount = uploadedCount
    scanInformation.scanningTotal = scanningTotal
    scanInformation.latestThumbPath = latestThumbPath
    scanInformation.latestScannedLists = latestScannedLists

    if (!lodash.isEmpty(scanInformation)) {
      scanInformation.deviceUsage = deviceUsage

      return scanInformation
    }

    return needScanInformation ? scanInformation : null
  }

  // 暂存 当前数据
  function stagingCurrentData(currentData, needIncludeInput) {
    return getStagingData(needIncludeInput).then(function(result) {
      var _stagingData = result

      if (!lodash.isPlainObject(currentData)) currentData = {}

      var _scanInformation = currentData.scanInformation

      _scanInformation = fixScanInformation(_scanInformation, false)

      if (appInstance) {
        if (lodash.isEmpty(_scanInformation)) _scanInformation = appInstance.scanInformation
      }

      _scanInformation = fixScanInformation(_scanInformation, false)

      if (!lodash.isEmpty(_scanInformation)) _stagingData.scanInformation = _scanInformation

      _scanInformation = _stagingData.scanInformation

      _scanInformation = fixScanInformation(_scanInformation)

      _stagingData.scanInformation = _scanInformation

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

        if (!lodash.isPlainObject(_stagingData)) _stagingData = {}

        var _scanInformation = _stagingData.scanInformation

        _scanInformation = fixScanInformation(_scanInformation, false)

        if (!hasStagingData && needIncludeInput) {
          if (lodash.isEmpty(_scanInformation)) _scanInformation = scanInformation
        }

        _stagingData.scanInformation = _scanInformation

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

      var scanInformation = result.scanInformation

      appInstance.scannedCount = scanInformation.scannedCount
      appInstance.uploadedCount = scanInformation.uploadedCount
      appInstance.scanningTotal = scanInformation.scanningTotal
      appInstance.latestThumbPath = scanInformation.latestThumbPath
      appInstance.latestScannedLists = scanInformation.latestScannedLists

      return result
    })
  }

  // 删除 暂存数据
  function deleteStagingData() {
    return db.removeItem(DEVICE_STAGING_DATA_KEY).then(function(result) {
      hasDirtyData = false

      local.remove(DEVICE_STAGING_DATA_KEY)

      stagingData = { scanInformation: scanInformation }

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
      {},
      destination,
      source,
      { deviceName: deviceName },
      function(destValue, srcValue, key, dest, src, stack) {
        if (!lodash.isArray(destValue) && !lodash.isArray(srcValue)) return

        return lodash.isFunction(srcValue) ? srcValue : lodash.cloneDeep(srcValue)
      }
    )

    deviceInformation = _deviceInformation

    return _deviceInformation
  }

  // 恢复 设备信息
  function restoreDeviceInformation(needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    if (!appInstance) return _deviceInformation

    // TODO 恢复逻辑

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

    var element = $refs.deviceContentBox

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
    startScanStatus(false)

    if (!deviceInstance) return

    if (
      deviceName === DEVICE_NAME_FOR_ZITU ||
      deviceName === DEVICE_NAME_FOR_FUJITSU_DSW ||
      deviceName === DEVICE_NAME_FOR_FUJITSU_7140
    ) {
      deviceInstance.use()
      deviceInstance.disconnect()
    } else if (deviceName === DEVICE_NAME_FOR_YINGYUAN) {
      deviceInstance.use()

      if (deviceInstance.socketIO && lodash.isFunction(deviceInstance.socketIO.disconnect)) {
        deviceInstance.socketIO.disconnect()
      }
    }

    updateDeviceInstance(null)
  }

  // 开始 扫描
  function startScan(needToggle) {
    needToggle = needToggle === true

    if (!deviceInstance) return false

    if (appInstance && !appInstance.canScan) {
      if (!needToggle) return null

      // TODO 停止扫描

      return
    }

    startScanStatus()

    if (deviceName === DEVICE_NAME_FOR_ZITU) {
      deviceInstance.startScan()
    } else if (deviceName === DEVICE_NAME_FOR_YINGYUAN) {
      deviceInstance.startScan()
    } else if (deviceName === DEVICE_NAME_FOR_FUJITSU_DSW) {
      deviceInstance.startScan()
    } else if (deviceName === DEVICE_NAME_FOR_FUJITSU_7140) {
      deviceInstance.startScan()
    }

    return true
  }

  // 处理 扫描结果
  function dealScanResult(scanResult, notCareResult) {
    notCareResult = notCareResult === true

    var result = scanResult

    scanResult = fixScanResult(scanResult)

    if (result instanceof Error || (!notCareResult && lodash.isEmpty(scanResult))) {
      if (result instanceof Error) scanFailureStatus()

      return
    }

    scanResult.deviceUsage = deviceUsage

    updateScannedCount()
    updateScanningTotal()

    uploadScanResult(scanResult)
    handshakeModelEmit(SCAN_RESULT_EVENT, scanResult)
  }

  // 上传 扫描结果
  function uploadScanResult(scanResult) {
    if (!needUpload) return null

    if (scanResult instanceof Error) return false

    scanResult = fixScanResult(scanResult)

    if (lodash.isEmpty(scanResult)) return false

    if (appInstance) appInstance.isUploading = true

    // var index = ++concurrencyCount
    var index = concurrencyCount++
    var canEmit = false

    var base64 = scanResult.base64
    var filename = scanResult.filename

    scanResult.index = index

    function task() {
      return uploadApi(base64, filename)
        .then(function(result) {
          var data = { index: index, result: result, scanResult: scanResult }

          updateUploadedCount()

          canEmit = dealUploadIndex(index)

          if (!canEmit) concurrencyCache[index] = data
          else handshakeModelEmit(SCAN_UPLOADED_EVENT, data)
        })
        .catch(function(error) {
          var data = { index: index, error: error, scanResult: scanResult }

          if (!scanResult.retryCount) scanResult.retryCount = 1

          if (scanResult.retryCount++ <= maxRetryCount) return task()

          canEmit = dealUploadIndex(index)

          if (!canEmit) concurrencyCache[index] = data
          else handshakeModelEmit(SCAN_UPLOAD_FAILURE_EVENT, data)
        })
        .finally(function() {
          setTimeout(function() {
            if (usePLimit) {
              if (pLimit.pendingCount || pLimit.activeCount) return
            } else if (pQueue.size || pQueue.pending) return

            scanResult.scanResult = lodash.cloneDeep(scanResult)

            if (!canEmit) {
              scanResult.hasScanUploadFinished = true

              return
            }

            if (appInstance) {
              if (appInstance.isScanning) {
                scanResult.hasScanUploadFinished = true

                concurrencyCache[index] = scanResult

                return
              }

              appInstance.isUploading = false
            }

            handshakeModelEmit(SCAN_UPLOAD_FINISHED_EVENT, scanResult)
          }, 0)
        })
    }

    if (usePLimit) pLimit(task)
    else pQueue.add(task)

    return true
  }

  // 处理 上传索引
  function dealUploadIndex(index) {
    index = Number.parseInt(index, 10) || 0
    index = Math.max(index, 0)

    if (index === finishedConcurrencyIndex + 1 || (index === 0 && index === finishedConcurrencyIndex)) {
      finishedConcurrencyIndex = index

      dealConcurrencyCache()

      return true
    }

    return false
  }

  // 处理 并发缓存
  function dealConcurrencyCache() {
    var indexLists = lodash.keys(concurrencyCache)
      .map(function(item) {
        return +item
      })
      .sort(function(a, b) {
        return a - b
      })

    lodash.forEach(function(item, index) {
      var data = concurrencyCache[item]

      // 理论上 不可能存在 小于等于 finishedConcurrencyIndex 的项目， 除非 concurrencyCount 计数产生循环 Number.MAX_SAFE_INTEGER
      if (item <= finishedConcurrencyIndex) {
        delete concurrencyCache[item]

        // 队列已空闲，尚未发送扫描结束通知，可能在等待继续放纸操作
        if (item === finishedConcurrencyIndex && data.hasScanUploadFinished) {
          if (appInstance) appInstance.isUploading = false

          handshakeModelEmit(SCAN_UPLOAD_FINISHED_EVENT, scanResult)
        }

        return
      }

      if (finishedConcurrencyIndex + 1 !== item) return false

      finishedConcurrencyIndex = item

      var error = data.error
      var scanResult = data.scanResult

      delete concurrencyCache[item]

      if (error) handshakeModelEmit(SCAN_UPLOAD_FAILURE_EVENT, data)
      else handshakeModelEmit(SCAN_UPLOADED_EVENT, data)

      if (!scanResult.hasScanUploadFinished) return

      if (appInstance) appInstance.isUploading = false

      handshakeModelEmit(SCAN_UPLOAD_FINISHED_EVENT, scanResult)
    })
  }

  // 初始化 设备
  function initializeDevice() {
    updateDeviceName()

    var _deviceName = void 0
    var _deviceInstance = null

    var CONSTANT = {}
    var DEVICE_NAME_MAP = {}

    if (
      deviceName === DEVICE_NAME_FOR_ZITU ||
      deviceName === DEVICE_NAME_FOR_YINGYUAN ||
      deviceName === DEVICE_NAME_FOR_FUJITSU_7140
    ) {
      DEVICE_NAME_MAP = HighScan.DEVICE_NAME_MAP

      _deviceName = DEVICE_NAME_MAP.ZITU

      if (deviceName === DEVICE_NAME_FOR_YINGYUAN) _deviceName = DEVICE_NAME_MAP.YINGYUAN
      else if (deviceName === DEVICE_NAME_FOR_FUJITSU_7140) _deviceName = DEVICE_NAME_MAP.FUJITSU7140

      _deviceInstance = HighScan.getHighScanInstanceByDeviceName(_deviceName, devicePort, deviceIp)

      CONSTANT = _deviceInstance.CONSTANT

      _deviceInstance.use(function(context, next) {
        var result = context.data || {}
        var action = context.action
        var errorCode = context.errorCode
        var messageType = context.messageType
        var functionName = context.functionName

        var data = result.data
        var code = result.code
        var filename = result.filename

        var isSuccess = errorCode === CONSTANT.SUCCESS_CODE

        console.log('context', isSuccess, data, context)

        if (
          messageType === CONSTANT.MESSAGE_TYPE_OPEN ||
          (deviceName === DEVICE_NAME_FOR_YINGYUAN && messageType === CONSTANT.CONNECT_SUCCESS)
        ) {
          updateDeviceInstance(_deviceInstance)
        }

        if (!deviceInstance) return

        if (
          messageType === CONSTANT.MESSAGE_TYPE_CLOSE ||
          messageType === CONSTANT.MESSAGE_TYPE_FAILURE ||
          messageType === CONSTANT.MESSAGE_TYPE_ERROR ||
          (
            deviceName === DEVICE_NAME_FOR_YINGYUAN && (
            messageType === CONSTANT.CONNECT_FAILURE ||
            messageType === CONSTANT.CONNECT_TIMEOUT ||
            messageType === CONSTANT.CONNECT_INTERRUPTED
          ))
        ) {
          closeDevice()

          _deviceInstance = null

          return
        }

        if (deviceName === DEVICE_NAME_FOR_ZITU) {
          isSuccess = errorCode === CONSTANT.SUCCESS_OK

          if (functionName === CONSTANT.START_SCAN) {
            if (!isSuccess) scanFailureStatus()
            // else startScanStatus()
          } else if (functionName === CONSTANT.IMAGE_SAVE_DONE) {
            dealScanResult(result)
          } else if (functionName === CONSTANT.SCAN_COMPLETE) {
            scanSuccessStatus()
          }
        } else if (deviceName === DEVICE_NAME_FOR_YINGYUAN) {
          // TODO 待验证，可能需要配合 action 一起控制
          isSuccess = errorCode === CONSTANT.SUCCESS_OK

          if (!isSuccess) scanFailureStatus()
          else if (code === CONSTANT.REALTIME_IMAGE_CODE) {
            dealScanResult(result)
          } else if (code === CONSTANT.SCAN_OVER_CODE) {
            scanSuccessStatus()
          }
        } else if (deviceName === DEVICE_NAME_FOR_FUJITSU_7140) {
          isSuccess = errorCode === CONSTANT.SUCCESS_OK

          if (!isSuccess) scanFailureStatus()
          else if (action === CONSTANT.SCANNING_NOTIFY) {
            deviceInstance
              .convertToBase64(filename)
              .then(function(result) {
                var data = result.data || {}

                dealScanResult(data)
              })
              .catch(function(error) {
                // TODO 有必要 catch 吗？有待验证
                dealScanResult(error)

                return Promise.reject(error)
              })
          } else if (action === CONSTANT.SCAN_FINISHED_NOTIFY) {
            scanSuccessStatus()
          }
        }
      })

      if (deviceName === DEVICE_NAME_FOR_YINGYUAN) {
        _deviceInstance.initializeScanner()
          .catch(function(error) {
            var code = error && error.code

            if (code !== 'ERR_NETWORK') return null

            closeDevice()

            _deviceInstance = null

            return Promise.reject(error)
          })
          .then(function(result) {
            updateDeviceInstance(_deviceInstance)
          })
      }
    } else if (deviceName === DEVICE_NAME_FOR_FUJITSU_DSW) {
      _deviceInstance = new HardwareIntegration.HardwareIntegrationTool(devicePort, deviceIp)

      _deviceInstance.use(function(context, next) {
        var result = context.data || {}
        var errorCode = context.errorCode
        var messageType = context.messageType

        var data = result.data
        var type = result.type
        var method = result.method

        var isSuccess = errorCode === HardwareIntegration.SUCCESS_CODE

        if (messageType === HardwareIntegration.MESSAGE_TYPE_OPEN) updateDeviceInstance(_deviceInstance)

        if (!deviceInstance) return

        if (messageType === HardwareIntegration.MESSAGE_TYPE_CLOSE || messageType === HardwareIntegration.MESSAGE_TYPE_ERROR) {
          closeDevice()

          _deviceInstance = null

          return
        }

        if (type !== HardwareIntegration.HIGH_SCAN_TYPE) return

        if (method === HardwareIntegration.HIGH_SCAN_START) {
          startScanStatus()
        } else if (method === HardwareIntegration.HIGH_SCAN_SCANNING) {
          dealScanResult(data)
        } else if (method === HardwareIntegration.HIGH_SCAN_SCANNED) {
          scanSuccessStatus()
        }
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
      data: data
    })
  }
  // 接口定义 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.startScan = startScan
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  DSW_HANDSHAKE_MODEL.getScanInformation = getScanInformation
  DSW_HANDSHAKE_MODEL.setScanInformation = setScanInformation
  DSW_HANDSHAKE_MODEL.setUploadedCount = setUploadedCount
  DSW_HANDSHAKE_MODEL.updateUploadedCount = updateUploadedCount
  DSW_HANDSHAKE_MODEL.getApplicationStatus = getApplicationStatus
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  DSW_HANDSHAKE_MODEL.openDevice = openDevice
  DSW_HANDSHAKE_MODEL.closeDevice = closeDevice
  // postmate-iframe end
})
