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
  var DEVICE_NAMESPACE = 'card-reader'
  var DEVICE_NAME_KEY = 'device-name'
  var DEVICE_INFORMATION_KEY = 'device-information'
  var DEVICE_STAGING_DATA_KEY = 'device-staging-data'
  var DEVICE_STAGING_DATA_DURATION = 60

  var READ_CARD_EVENT = 'read-card'
  var READ_CARD_STARTED_EVENT = 'read-started-card'
  var READ_CARD_STOPPED_EVENT = 'read-stopped-card'
  var READ_CARD_CANCEL_EVENT = 'read-card-cancel'
  var READ_CARD_CONFIRM_EVENT = 'read-card-confirm'

  var DEVICE_NAME_FOR_HUASHI = 'visionchina-electronics' // 华视电子
  var DEVICE_NAME_FOR_HUASHI_DSW = 'visionchina-electronics-dsw' // 华视电子，基于 DSW 硬件集成服务
  var DEVICE_NAME_FOR_MHCX_DSW = 'mhcx-dsw' // 金诚信，基于 DSW 硬件集成服务
  var DEVICE_NAME_FOR_SKOW = 'skow' // 斯科 RFID

  var DEFAULT_DEVICE_NAME = DEVICE_NAME_FOR_HUASHI

  var DEVICE_OPTIONS = [
    { label: '华视电子', value: DEVICE_NAME_FOR_HUASHI },
    { label: '华视电子-DSW 硬件服务', value: DEVICE_NAME_FOR_HUASHI_DSW },
    { label: '金诚信-DSW 硬件服务', value: DEVICE_NAME_FOR_MHCX_DSW },
    { label: '斯科 RFID', value: DEVICE_NAME_FOR_SKOW }
  ]

  var DEVICE_NAME_MAP = {
    huashi: DEVICE_NAME_FOR_HUASHI,
    'huashi-dsw': DEVICE_NAME_FOR_HUASHI_DSW
  }

  var DEVICE_NAME_LISTS = [
    DEVICE_NAME_FOR_HUASHI,
    DEVICE_NAME_FOR_HUASHI_DSW,
    DEVICE_NAME_FOR_MHCX_DSW,
    DEVICE_NAME_FOR_SKOW
  ]

  var DEVICE_IDENTIFICATION_CARD_LISTS = [
    DEVICE_NAME_FOR_HUASHI,
    DEVICE_NAME_FOR_HUASHI_DSW,
    DEVICE_NAME_FOR_MHCX_DSW
  ]

  var DEVICE_RFID_LISTS = [DEVICE_NAME_FOR_SKOW]

  var DEVICE_NEED_CARD_LISTS = [DEVICE_NAME_FOR_SKOW]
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

  var cardType = queryString.cardType || ''
  var cardInformation = queryString.cardInformation
  var needContinuousRead = queryString.needContinuousRead != null && !FALSITY_REGEXP.test(queryString.needContinuousRead)

  cardInformation = fixCardInformation(cardInformation)

  var allowSwitchDevice = queryString.allowSwitchDevice != null && !FALSITY_REGEXP.test(queryString.allowSwitchDevice)
  var allowEmptyConfirm = queryString.allowEmptyConfirm != null && !FALSITY_REGEXP.test(queryString.allowEmptyConfirm)
  var needOperationButton = queryString.needOperationButton != null && !FALSITY_REGEXP.test(queryString.needOperationButton)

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

  var stagingData = { cardInformation: {} }
  var deviceInformation = { cardType: '' }

  var $document = $(document)
  var $app = $('#app')

  // 设备控制 start
  var $deviceControlAction = $('#deviceControlAction')

  var $deviceControlFullscreen = $('#deviceControlFullscreen')
  var $deviceControlFullscreenIcon = $('#deviceControlFullscreenIcon')

  var $deviceControlRefresh = $('#deviceControlRefresh')
  var $deviceControlClose = $('#deviceControlClose')

  var $deviceControlReadCard = $('#deviceControlReadCard')
  var $deviceControlStopRead = $('#deviceControlStopRead')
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

          cardType: deviceInformation.cardType,
          cardTypeLists: [],

          isReading: false,
          cardInformation: {},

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
        isIdCardMode: function() {
          var deviceName = this.deviceName

          return DEVICE_IDENTIFICATION_CARD_LISTS.includes(deviceName)
        },
        isRFIDMode: function() {
          var deviceName = this.deviceName

          return DEVICE_RFID_LISTS.includes(deviceName)
        },
        cardTypeCount: function() {
          var cardTypeLists = this.cardTypeLists

          return cardTypeLists.length || 0
        },
        hasCardInformation: function() {
          var cardInformation = this.cardInformation

          return lodash.isPlainObject(cardInformation) && !lodash.isEmpty(cardInformation)
        },
        canConfirm: function() {
          var hasCardInformation = this.hasCardInformation
          var allowEmptyConfirm = this.allowEmptyConfirm

          return hasCardInformation || allowEmptyConfirm
        },
        canRead: function() {
          var isReading = this.isReading
          var canOperate = this.canOperate

          return !isReading && canOperate
        },
        fullscreenText: function() {
          var isFullscreen = this.isFullscreen

          return isFullscreen ? '退出全屏' : '开启全屏'
        },
        cardOperationText: function() {
          var isReading = this.isReading

          return isReading ? '停止' : '读卡'
        },
        cardOperationType: function() {
          var isReading = this.isReading

          return isReading ? 'danger' : 'primary'
        },
        readCardTipText: function() {
          var isReading = this.isReading

          return isReading ? '请将卡片放置读卡区域' : '请点击读卡，并将卡片放置读卡区域'
        }
      },
      watch: {
        deviceName: function(val, oldVal) {
          updateDeviceName(val)
        },
        isReading: function(val, oldVal) {
          if (!lodash.isBoolean(val)) {
            this.isReading = !!val

            return
          }

          if (val) handshakeModelEmit(READ_CARD_STARTED_EVENT)
          else handshakeModelEmit(READ_CARD_STOPPED_EVENT)
        },
        cardType: function(val, oldVal) {
          // if (oldVal != null) stopRead(oldVal)

          switchRead(val)

          updateDeviceInformation({ cardType: val })
        },
        hasCardInformation: function(val, oldVal) {
          if (!val) return

          this.$nextTick(function() {
            initializeViewerJs(true)
          })
        },
        cardInformation: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            isFinished = false
            hasDirtyData = true

            stagingCurrentData({ cardInformation: val })

            this.$nextTick(function() {
              updateViewerJs()
            })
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
        readCardHandler: function(needContinueRead) {
          readCard(needContinueRead, true)
        },
        stopReadHandler: function() {
          stopRead()
        },
        confirmHandler: function(needReset) {
          emitReadCardResult(needReset)
        },
        cancelHandler: function() {
          handshakeModelEmit(READ_CARD_CANCEL_EVENT)
        },
        refreshHandler: function(needDeleteStagingData, useQueryString) {
          refresh(needDeleteStagingData, useQueryString)
        },
        fullscreenHandler: function() {
          fullScreen()
        },
        openDeviceHandler: function(needDeleteStagingData, useQueryString) {
          openDevice(needDeleteStagingData, useQueryString)
        },
        closeDeviceHandler: function() {
          closeDevice()
        },
        avatarErrorHandler: function() {
          var cardInformation = this.cardInformation
          var hasCardInformation = this.hasCardInformation

          if (!hasCardInformation) return

          cardInformation.avatar = ''
          cardInformation.avatarBase64 = ''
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

    var cardType = appInstance.cardType
    var cardTypeLists = appInstance.cardTypeLists

    var isReading = appInstance.isReading
    var cardInformation = appInstance.cardInformation

    var allowSwitchDevice = appInstance.allowSwitchDevice
    var allowEmptyConfirm = appInstance.allowEmptyConfirm
    var needOperationButton = appInstance.needOperationButton

    // 计算属性
    var canOperate = appInstance.canOperate
    var isIdCardMode = appInstance.isIdCardMode
    var isRFIDMode = appInstance.isRFIDMode
    var cardTypeCount = appInstance.cardTypeCount
    var hasCardInformation = appInstance.hasCardInformation
    var canConfirm = appInstance.canConfirm
    var canRead = appInstance.canRead
    var fullscreenText = appInstance.fullscreenText
    var cardOperationText = appInstance.cardOperationText
    var cardOperationType = appInstance.cardOperationType
    var readCardTipText = appInstance.readCardTipText

    // 应用状态
    var applicationStatus = {
      deviceName: deviceName,
      deviceUsage: deviceUsage,
      isFullscreen: isFullscreen,
      cardType: cardType,
      cardTypeLists: cardTypeLists,
      isReading: isReading,
      cardInformation: cardInformation,
      allowSwitchDevice: allowSwitchDevice,
      allowEmptyConfirm: allowEmptyConfirm,
      needOperationButton: needOperationButton,
      canOperate: canOperate,
      isIdCardMode: isIdCardMode,
      isRFIDMode: isRFIDMode,
      cardTypeCount: cardTypeCount,
      hasCardInformation: hasCardInformation,
      canConfirm: canConfirm,
      canRead: canRead,
      fullscreenText: fullscreenText,
      cardOperationText: cardOperationText,
      cardOperationType: cardOperationType,
      readCardTipText: readCardTipText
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

  // 获取 卡片信息
  function getCardInformation(needReset, needDeleteStagingData) {
    needReset = needReset === true
    needDeleteStagingData = needDeleteStagingData !== false

    var cardInformation = {}

    if (appInstance) {
      cardInformation = appInstance.cardInformation

      if (needReset) appInstance.cardInformation = {}
    }

    cardInformation = fixCardInformation(cardInformation)

    var result = {
      deviceName: deviceName,
      deviceUsage: deviceUsage,
      cardInformation: cardInformation
    }

    handshakeModelEmit(READ_CARD_CONFIRM_EVENT, result)

    if (needDeleteStagingData) {
      isFinished = true
      hasDirtyData = false

      deleteStagingData()
    }

    return result
  }

  function emitReadCardResult(needReset, needDeleteStagingData) {
    return getCardInformation(needReset, needDeleteStagingData)
  }

  // 设置 卡片信息
  function setCardInformation(cardInformation) {
    cardInformation = fixCardInformation(cardInformation)

    stagingCurrentData({ cardInformation: cardInformation })

    if (!appInstance) return

    appInstance.cardInformation = cardInformation
  }

  // 修正 卡片信息
  function fixCardInformation(cardInformation, needCardInformation) {
    needCardInformation = needCardInformation !== false

    if (!lodash.isPlainObject(cardInformation)) {
      if (cardInformation == null) cardInformation = {}
      else cardInformation = { cardNo: cardInformation }
    }

    try {
      cardInformation = JSON.parseNil(cardInformation)
    } catch(error) {
      // TODO 解析异常
    }

    if (!lodash.isEmpty(cardInformation)) {
      cardInformation.deviceName = deviceName,
      cardInformation.deviceUsage = deviceUsage

      return cardInformation
    }

    return needCardInformation ? cardInformation : null
  }

  // 暂存 当前数据
  function stagingCurrentData(currentData, needIncludeInput) {
    return getStagingData(needIncludeInput).then(function(result) {
      var _stagingData = result

      if (!lodash.isPlainObject(currentData)) {
        if (currentData == null) currentData = {}
        else currentData = { cardInformation: currentData }
      }

      var _cardInformation = currentData.cardInformation

      if (appInstance) {
        if (_cardInformation == null) _cardInformation = appInstance.cardInformation
      }

      if (_cardInformation != null) _stagingData.cardInformation = _cardInformation

      _cardInformation = _stagingData.cardInformation
      _cardInformation = fixCardInformation(_cardInformation)

      _stagingData.cardInformation = _cardInformation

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

        if (!lodash.isPlainObject(_stagingData)) {
          if (_stagingData == null) _stagingData = {}
          else _stagingData = { cardInformation: _stagingData }
        }

        var _cardInformation = _stagingData.cardInformation

        _cardInformation = fixCardInformation(_cardInformation)

        if (!hasStagingData && needIncludeInput) {
          if (lodash.isEmpty(_cardInformation)) _cardInformation = cardInformation
        }

        _stagingData.cardInformation = _cardInformation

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

      appInstance.cardInformation = result.cardInformation

      return result
    })
  }

  // 删除 暂存数据
  function deleteStagingData() {
    return db.removeItem(DEVICE_STAGING_DATA_KEY).then(function(result) {
      hasDirtyData = false

      local.remove(DEVICE_STAGING_DATA_KEY)

      stagingData = { cardInformation: {} }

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
      { cardType: cardType },
      destination,
      source,
      { deviceName: deviceName },
      function(destValue, srcValue, key, dest, src, stack) {
        if (!lodash.isArray(destValue) && !lodash.isArray(srcValue)) return

        return lodash.isFunction(srcValue) ? srcValue : lodash.cloneDeep(srcValue)
      }
    )

    var _cardType = _deviceInformation.cardType
    _cardType = _cardType == null ? '' : String(_cardType)

    _deviceInformation.cardType = _cardType

    deviceInformation = _deviceInformation

    return _deviceInformation
  }

  // 恢复 设备信息
  function restoreDeviceInformation(needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    if (!appInstance) return _deviceInformation

    appInstance.cardType = _deviceInformation.cardType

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

    var element = $refs.deviceContentBlock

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
    stopRead()

    if (!deviceInstance) return

    if (
      deviceName === DEVICE_NAME_FOR_HUASHI_DSW ||
      deviceName === DEVICE_NAME_FOR_MHCX_DSW ||
      deviceName === DEVICE_NAME_FOR_SKOW
    ) {
      deviceInstance.use()
      deviceInstance.disconnect()
    }

    updateDeviceInstance(null)
  }

  // 统一 读卡类型列表
  function unifyCardTypeLists(cardTypeLists, isRecursion) {
    isRecursion = isRecursion === true

    var isInvalid = !cardTypeLists || (!lodash.isString(cardTypeLists) && !lodash.isArray(cardTypeLists))

    if (isInvalid && !isRecursion && appInstance) {
      cardTypeLists = appInstance.cardTypeLists

      return unifyCardTypeLists(cardTypeLists, true)
    }

    cardTypeLists = lodash.castArray(cardTypeLists)
      .map(function(item, index) {
        if (item && lodash.isString(item)) return { label: item, value: index }

        return item
      })
      .filter(function(item) {
        return lodash.isPlainObject(item) && !!item.label
      })

    cardTypeLists.forEach(function(item) {
      item.value = String(item.value)
    })

    cardTypeLists = lodash.uniqBy(cardTypeLists, 'value')

    return cardTypeLists
  }

  //  更新 读卡类型列表
  function updateCardTypeLists(cardTypeLists, needSwitchRead) {
    if (!appInstance) return

    var cardType = appInstance.cardType

    cardTypeLists = unifyCardTypeLists(cardTypeLists)

    var card = cardTypeLists.find(function(item) {
      return item.value === cardType
    })

    if (!card) card = cardTypeLists[cardType] || cardTypeLists[0]

    if (card) cardType = card.value

    appInstance.cardType = cardType
    appInstance.cardTypeLists = cardTypeLists

    if (needSwitchRead !== true) return

    switchRead()
  }

  var debouncedUpdateCardTypeLists = lodash.debounce(updateCardTypeLists, 300, { leading: false, trailing: true })

  // 获取 读卡类型
  function getCard(card, needDefault) {
    card = card == null ? true : card
    needDefault = needDefault === true

    if (card === true) {
      if (appInstance) card = appInstance.cardType
      else card = void 0
    }

    var cardType = card && card.value
    cardType = cardType == null ? card : cardType

    cardType = cardType == null ? cardType : String(cardType)

    var cardTypeLists = unifyCardTypeLists()

    var card = cardTypeLists.find(function(item) {
      return item.value === cardType
    })

    if (!card) card = cardTypeLists[cardType] || card

    if (!needDefault) return card

    if (!card) card = cardTypeLists[0] || card

    return card
  }

  // 切换 读卡
  function switchRead(card) {
    if (!DEVICE_NEED_CARD_LISTS.includes(deviceName)) return null

    if (!deviceInstance) return false

    card = getCard(card)

    if (!card) return false

    var cardType = card.value

    if (appInstance) appInstance.cardType = cardType

    if (deviceName === DEVICE_NAME_FOR_SKOW) {
      deviceInstance.stopDeviceOperation()

      cardType = +cardType
      cardType = lodash.isNaN(cardType) ? void 0 : cardType

      deviceInstance.readTag(void 0, cardType)

      if (appInstance) appInstance.isReading = true
    }

    return true
  }

  var debouncedSwitchRead = lodash.debounce(switchRead, 300, { leading: false, trailing: true })

  // 停止 读卡
  function stopRead() {
    if (!deviceInstance) return Promise.resolve(false)

    delete dealReadCardResult.needContinueRead

    var promise = Promise.resolve(true)

    if (deviceName === DEVICE_NAME_FOR_HUASHI) {
      promise = deviceInstance.stopReadCard()
    } else if (deviceName === DEVICE_NAME_FOR_HUASHI_DSW || deviceName === DEVICE_NAME_FOR_MHCX_DSW) {
      deviceInstance.stopIdentityCard()
    } else if (deviceName === DEVICE_NAME_FOR_SKOW) {
      deviceInstance.stopDeviceOperation()
    }

    return promise.finally(function() {
      if (appInstance) appInstance.isReading = false
    })
  }

  // 读卡
  function readCard(needContinueRead, needToggle) {
    needToggle = needToggle === true
    needContinueRead = needContinueRead == null ? needContinuousRead : !!needContinueRead

    if (!deviceInstance) return false

    if (appInstance && !appInstance.canRead) {
      if (!needToggle) return null

      stopRead()

      return
    }

    dealReadCardResult.needContinueRead = needContinueRead

    var cardType = void 0

    if (appInstance) cardType = appInstance.cardType

    var card = getCard()

    if (!card && DEVICE_NEED_CARD_LISTS.includes(deviceName)) {
      delete dealReadCardResult.needContinueRead

      return false
    }

    if (appInstance) {
      appInstance.isReading = true
      appInstance.cardInformation = {}
    }

    if (deviceName === DEVICE_NAME_FOR_HUASHI) {
      deviceInstance.startReadCard(needContinueRead)
    } else if (deviceName === DEVICE_NAME_FOR_HUASHI_DSW || deviceName === DEVICE_NAME_FOR_MHCX_DSW) {
      var cardTypeIndex = HardwareIntegration.IDENTITY_CARD_HSDZ_TYPE

      if (deviceName === DEVICE_NAME_FOR_MHCX_DSW) cardTypeIndex = HardwareIntegration.IDENTITY_CARD_JCX_TYPE

      deviceInstance.timerIdForIDCard = 0
      deviceInstance.startIdentityCard(cardTypeIndex)
    } else if (deviceName === DEVICE_NAME_FOR_SKOW) {
      cardType = +cardType
      cardType = lodash.isNil(cardType) ? void 0 : cardType

      deviceInstance.readTag(void 0, cardType)
    }

    return true
  }

  // 处理 读卡结果
  function dealReadCardResult(readCardResult, notCareResult) {
    notCareResult = notCareResult === true

    var result = readCardResult
    var needContinueRead = dealReadCardResult.needContinueRead === true

    readCardResult = fixCardInformation(readCardResult)

    if (result instanceof Error || (!notCareResult && lodash.isEmpty(readCardResult))) {
      if (result instanceof Error) stopRead()

      return
    }

    readCardResult.deviceName = deviceName
    readCardResult.deviceUsage = deviceUsage

    var age = void 0
    var birthday = void 0
    var birthdayInstance = null

    var avatar = ''
    var avatarBase64 = ''

    var startDate = void 0
    var endDate = void 0

    var dayjsInstance = dayjs()

    if (deviceName === DEVICE_NAME_FOR_HUASHI) {
      birthday = readCardResult.birthday
      birthdayInstance = birthday ? dayjs(birthday) : null

      if (birthdayInstance && birthdayInstance.isValid()) {
        age = dayjsInstance.diff(birthdayInstance, 'year')
      }

      readCardResult.name = readCardResult.partyName
      readCardResult.age = age

      avatar = String(readCardResult.avatar || '')
      avatarBase64 = avatar.replace(CustomValidator.BASE64_URL_REGEXP, '')
      avatar = avatarBase64 ? avatar : avatarBase64

      readCardResult.avatar = avatar
      readCardResult.avatarBase64 = avatarBase64

      readCardResult.cardNo = readCardResult.certNumber

      readCardResult.address = readCardResult.certAddress
      readCardResult.issueOrganization = readCardResult.certOrg
    } else if (deviceName === DEVICE_NAME_FOR_HUASHI_DSW || deviceName === DEVICE_NAME_FOR_MHCX_DSW) {
      birthday = readCardResult.Birthday
      birthdayInstance = birthday ? dayjs(birthday) : null

      if (birthdayInstance && birthdayInstance.isValid()) {
        age = dayjsInstance.diff(birthdayInstance, 'year')
      }

      readCardResult.name = readCardResult.Name
      readCardResult.gender = readCardResult.Sex
      readCardResult.age = age
      readCardResult.nation = readCardResult.Nation

      avatar = String(readCardResult.Img || '')
      avatarBase64 = avatar.replace(CustomValidator.BASE64_URL_REGEXP, '')
      avatar = avatarBase64 ? avatar : avatarBase64

      readCardResult.avatar = avatar
      readCardResult.avatarBase64 = avatarBase64

      readCardResult.cardNo = readCardResult.ICNo
      readCardResult.birthday = readCardResult.Birthday

      readCardResult.address = readCardResult.Address
      readCardResult.issueOrganization = readCardResult.SignUnit

      startDate = readCardResult.BeginTime
      endDate = readCardResult.EndTime

      startDate = startDate ? dayjs(startDate).format('date') : ''
      endDate = endDate === '长期' ? endDate : (endDate ? dayjs(endDate).format('date') : '')

      readCardResult.startDate = startDate
      readCardResult.endDate = endDate
    }

    handshakeModelEmit(READ_CARD_EVENT, readCardResult)

    if (appInstance) appInstance.cardInformation = readCardResult

    if (!needContinueRead) {
      stopRead()

      delete dealReadCardResult.needContinueRead

      if (appInstance) appInstance.isReading = false
    }
  }

  // 初始化 设备
  function initializeDevice() {
    updateDeviceName()

    var _deviceName = void 0
    var _deviceInstance = null

    var CONSTANT = {}
    var DEVICE_NAME_MAP = {}

    if (deviceName === DEVICE_NAME_FOR_HUASHI) {
      DEVICE_NAME_MAP = IdentificationCard.DEVICE_NAME_MAP

      _deviceName = DEVICE_NAME_MAP.HUASHI

      _deviceInstance = IdentificationCard.getIdentityCardInstanceByDeviceName(_deviceName, deviceIp, devicePort)

      CONSTANT = _deviceInstance.CONSTANT

      if (deviceName === DEVICE_NAME_FOR_HUASHI) {
        _deviceInstance.readSafeSerialNumber()
          .catch(function(error) {
            var code = error && error.code

            if (code !== 'ERR_NETWORK') return null

            closeDevice()

            _deviceInstance = null

            return Promise.reject(error)
          })
          .then(function(result) {
            updateDeviceInstance(_deviceInstance)

            if (result === null) return

            readCard()
          })

        _deviceInstance.on(CONSTANT.READ_CARD_EVENT, function(result) {
          var data = result.data

          dealReadCardResult(data)
        })
      }
    } else if (deviceName === DEVICE_NAME_FOR_HUASHI_DSW || deviceName === DEVICE_NAME_FOR_MHCX_DSW) {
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

          readCard()
        }

        if (!deviceInstance) return

        if (messageType === HardwareIntegration.MESSAGE_TYPE_CLOSE || messageType === HardwareIntegration.MESSAGE_TYPE_ERROR) {
          closeDevice()

          _deviceInstance = null

          return
        }

        if (!HardwareIntegration.IDENTITY_CARD_TYPE_LISTS.includes(type)) return

        if (method === HardwareIntegration.IDENTITY_CARD_READ) {
          dealReadCardResult(data)
        }
      })
    } else if (deviceName === DEVICE_NAME_FOR_SKOW) {
      DEVICE_NAME_MAP = RFID.DEVICE_NAME_MAP

      _deviceName = DEVICE_NAME_MAP.SKOW

      _deviceInstance = new RFID.getRFIDInstanceByDeviceName(_deviceName, deviceIp, devicePort)

      CONSTANT = _deviceInstance.CONSTANT

      _deviceInstance.use(function(context, next) {
        var result = context.data || {}
        var errorCode = context.errorCode
        var messageType = context.messageType

        var wid = result.wid
        var data = result.data

        var isSuccess = errorCode === CONSTANT.SUCCESS_CODE

        if (messageType === CONSTANT.MESSAGE_TYPE_OPEN) {
          updateDeviceInstance(_deviceInstance)

          readCard()
        }

        if (!deviceInstance) return

        if (messageType === CONSTANT.MESSAGE_TYPE_CLOSE || messageType === CONSTANT.MESSAGE_TYPE_FAILURE) {
          closeDevice()

          _deviceInstance = null

          return
        }

        if (deviceName === DEVICE_NAME_FOR_SKOW) {
          if (!isSuccess) return

          if (wid === CONSTANT.TAG_REPORT_EVENT_EPC || wid === CONSTANT.TAG_REPORT_EVENT_6B || wid === CONSTANT.TAG_REPORT_EVENT_GB) {
            dealReadCardResult(data)
          }
        }
      })

      setTimeout(function(e) {
        if (deviceName === DEVICE_NAME_FOR_SKOW) {
          var cardTypeLists = [
            { label: '6C 标签', value: CONSTANT.TAG_TYPE_6C },
            { label: '6B 标签', value: CONSTANT.TAG_TYPE_6B },
            { label: 'GB 标签', value: CONSTANT.TAG_TYPE_GB }
          ]

          updateCardTypeLists(cardTypeLists, true)
        }
      }, 300)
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
  // 接口定义 end

  // postmate-iframe start
  DSW_HANDSHAKE_MODEL.refresh = refresh
  DSW_HANDSHAKE_MODEL.readCard = readCard
  DSW_HANDSHAKE_MODEL.stopRead = stopRead
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  DSW_HANDSHAKE_MODEL.getCardInformation = getCardInformation
  DSW_HANDSHAKE_MODEL.setCardInformation = setCardInformation
  DSW_HANDSHAKE_MODEL.getApplicationStatus = getApplicationStatus
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  DSW_HANDSHAKE_MODEL.openDevice = openDevice
  DSW_HANDSHAKE_MODEL.closeDevice = closeDevice
  DSW_HANDSHAKE_MODEL.switchRead = switchRead
  // postmate-iframe end
})
