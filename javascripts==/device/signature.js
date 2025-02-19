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
  var DEVICE_NAMESPACE = 'signature'
  var DEVICE_NAME_KEY = 'device-name'
  var DEVICE_INFORMATION_KEY = 'device-information'
  var DEVICE_STAGING_DATA_KEY = 'device-staging-data'
  var DEVICE_STAGING_DATA_DURATION = 60

  var SIGNATURE_EVENT = 'signature'
  var FINGERPRINT_EVENT = 'fingerprint'
  var SIGNATURE_FINGERPRINT_EVENT = 'signature-fingerprint'
  var SFP_PDF_EVENT = 'sfp-pdf'
  var SFP_PDFJS_EVENT = 'sfp-pdfjs'
  var SFP_VIDEO_EVENT = 'sfp-video'
  var SFP_RESULT_EVENT = 'sfp-result'
  var SFP_CANCEL_EVENT = 'sfp-cancel'
  var SFP_CONFIRM_EVENT = 'sfp-confirm'
  var SFP_STARTED_EVENT = 'sfp-started-confirm'
  var SFP_ENDED_EVENT = 'sfp-ended-confirm'

  var PDF_KEY = 'pdf'
  var SFP_KEY = 'sfp'
  var VIDEO_KEY = 'video'
  var SIGNATURE_KEY = 'signature'
  var FINGERPRINT_KEY = 'fingerprint'

  var SFP_TYPE_LISTS = [SFP_KEY, SIGNATURE_KEY, FINGERPRINT_KEY]
  var SFP_PDF_TYPE_LISTS = [PDF_KEY, SFP_KEY, SIGNATURE_KEY, FINGERPRINT_KEY]

  var SFP_KEY_LISTS = ['blob', 'base64', 'base64Bmp', 'base64Image']
  var PDF_KEY_LISTS = ['pdfUrl', 'pdfFile', 'pdfBlob', 'pdfBase64']
  var VIDEO_KEY_REGEXP = /^video(\d*)(Url|File|Blob|Base64)$/
  var VIDEO_URL_KEY_REGEXP = /^video([1-9]\d*)Url$/

  var VIDEO_KEY_MAP = {
    'previewURL': 'videoUrl',
    'base64': 'videoBase64'
  }

  var VIDEO_INDEX_LISTS = ['', '0', '1']

  var DEFAULT_TEXT_COLOR = '#000'
  var TEXT_COLOR_LISTS = ['#000', '#f00']

  // 12 14 16 18 20 24 28 30 32 36 40 48
  var DEFAULT_FONT_SIZE = 24
  var FONT_SIZE_LISTS = [
    { label: '超大', value: 48 },
    { label: '特大', value: 40 },
    { label: '大号', value: 32 },
    { label: '中号', value: 28 },
    { label: '正常', value: 24 },
    { label: '小号', value: 18 },
    { label: '超小', value: 12 }
  ]

  /**
   * [only-]name[-(fp|signature|fingerprint)][-pdf][-video][-network]
   * name: sfp
   * *name-pdf*: with pdf
   * *name*-video: with video
   * only-name*: only has a certain function
   * only-name: signature
   * only-name-fp: fingerprint
   * name-video: sfp-video
   * only-name-video: signature-video
   * only-name-fp-video: fingerprint-video
  **/
  var DEVICE_NAME_FOR_HANVON = 'hanvon' // 汉王签捺板
  var DEVICE_NAME_FOR_ONLY_HANVON = 'only-hanvon' // 汉王签字板，仅签字
  var DEVICE_NAME_FOR_JIEYU_PDF_VIDEO = 'jieyu-pdf-video' // 捷宇PDF签捺板，带录像，目前仅用于笔录
  var DEVICE_NAME_FOR_XINTU_VIDEO = 'xintu-video' // 鑫图签捺板，带录像，尚未实际应用
  var DEVICE_NAME_FOR_YIGUANG = 'yiguang' // 益光签捺板，最初用于广州笔录
  var DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO = 'gosuncn-pdf-video' // 高新兴PDF签捺板，带录像，最初用于广州笔录
  var DEVICE_NAME_FOR_ONLY_ZHIANG_FP = 'only-zhiang-fp' // 指昂捺印板
  var DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP = 'only-zkteco-fp' // 中控捺印板

  var DEFAULT_DEVICE_NAME = DEVICE_NAME_FOR_HANVON

  var DEVICE_OPTIONS = [
    { label: '汉王签捺板', value: DEVICE_NAME_FOR_HANVON },
    { label: '汉王签字板-仅签字', value: DEVICE_NAME_FOR_ONLY_HANVON },
    { label: '捷宇PDF签捺板-带录像', value: DEVICE_NAME_FOR_JIEYU_PDF_VIDEO },
    { label: '鑫图签捺板-带录像', value: DEVICE_NAME_FOR_XINTU_VIDEO },
    { label: '益光签捺板', value: DEVICE_NAME_FOR_YIGUANG },
    { label: '高新兴PDF签捺板-带录像', value: DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO },
    { label: '指昂捺印板', value: DEVICE_NAME_FOR_ONLY_ZHIANG_FP },
    { label: '中控捺印板', value: DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP }
  ]

  var DEVICE_NAME_MAP = {
    'only-hanvon-signature': DEVICE_NAME_FOR_ONLY_HANVON,
    'jieyu-pdf-video-network': DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    'only-zhongkong-fp': DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP
  }

  var DEVICE_NAME_LISTS = [
    DEVICE_NAME_FOR_HANVON,
    DEVICE_NAME_FOR_ONLY_HANVON,
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    DEVICE_NAME_FOR_XINTU_VIDEO,
    DEVICE_NAME_FOR_YIGUANG,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO,
    DEVICE_NAME_FOR_ONLY_ZHIANG_FP,
    DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP
  ]

  var DEVICE_INDEPENDENT_SIGNATURE_LISTS = [
    DEVICE_NAME_FOR_HANVON,
    DEVICE_NAME_FOR_ONLY_HANVON,
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    DEVICE_NAME_FOR_XINTU_VIDEO,
    DEVICE_NAME_FOR_YIGUANG,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
  ]

  var DEVICE_INDEPENDENT_FINGERPRINT_LISTS = [
    DEVICE_NAME_FOR_HANVON,
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    DEVICE_NAME_FOR_XINTU_VIDEO,
    DEVICE_NAME_FOR_YIGUANG,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO,
    DEVICE_NAME_FOR_ONLY_ZHIANG_FP,
    DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP
  ]

  var DEVICE_WITH_PDF_LISTS = [
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
  ]

  var DEVICE_WITH_SFP_LISTS = [
    DEVICE_NAME_FOR_HANVON,
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
  ]

  var DEVICE_WITH_VIDEO_LISTS = [
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO,
    DEVICE_NAME_FOR_XINTU_VIDEO,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
  ]

  var DEVICE_NEED_PREVIEW_VIDEO_LISTS = [
    DEVICE_NAME_FOR_JIEYU_PDF_VIDEO
  ]

  var DEVICE_MANUAL_MERGE_SFP_LISTS = [
    DEVICE_NAME_FOR_XINTU_VIDEO,
    DEVICE_NAME_FOR_YIGUANG,
    DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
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

  var isNetworkDevice = /-network$/.test(deviceName)

  var deviceIp = queryString.deviceIp || void 0
  var devicePort = queryString.devicePort || void 0

  if (!CustomValidator.IP_REGEXP.test(deviceIp) && lodash.toLower(deviceIp) !== 'localhost') deviceIp = void 0

  devicePort = CustomValidator.checkPort(devicePort, false) ? +devicePort : void 0

  var pdfUrl = queryString.pdfUrl || ''
  var pdfjsUrl = queryString.pdfjsUrl || '/pdfjs/web/viewer.html'
  var signedPDFUrl = queryString.signedPDFUrl || pdfUrl
  var forceUsePDFJS = queryString.forceUsePDFJS != null && !FALSITY_REGEXP.test(queryString.forceUsePDFJS)

  var sfpInformation = queryString.sfpInformation
  var pdfInformation = queryString.pdfInformation
  var enableRecord = queryString.enableRecord != null && !FALSITY_REGEXP.test(queryString.enableRecord)

  sfpInformation = fixSFPInformation(sfpInformation, void 0, null)
  pdfInformation = fixPDFInformation(pdfInformation, void 0, null)

  var uploadUrl = queryString.uploadUrl || '/device-signature-api/uploadBase64'
  var uploadData = queryString.uploadData
  var fileField = queryString.fileField || 'base64'

  if (!lodash.isPlainObject(uploadData)) {
    if (uploadData && lodash.isString(uploadData)) uploadData = { token: uploadData }
    else uploadData = {}
  }

  var needUpload = queryString.needUpload != null && !FALSITY_REGEXP.test(queryString.needUpload)
  var needPreview = queryString.needPreview != null && !FALSITY_REGEXP.test(queryString.needPreview)
  var needFullRecovery = queryString.needFullRecovery != null && !FALSITY_REGEXP.test(queryString.needFullRecovery)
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

  var storeState = {}
  var mutationMap = {}

  var recordVideoResult = {}

  var stagingData = { sfpInformation: sfpInformation, pdfInformation: pdfInformation }
  var deviceInformation = { enableRecord: enableRecord }

  var $document = $(document)
  var $app = $('#app')

  // 设备控制 start
  var $deviceControlAction = $('#deviceControlAction')

  var $deviceControlFullscreen = $('#deviceControlFullscreen')
  var $deviceControlFullscreenIcon = $('#deviceControlFullscreenIcon')

  var $deviceControlRefresh = $('#deviceControlRefresh')
  var $deviceControlClose = $('#deviceControlClose')

  var $deviceControlTextSignature = $('#deviceControlTextSignature')
  // 设备控制 end

  var appDom = $app.get(0)

  initialize()

  function initialize() {
    updateDeviceName()
    saveDeviceInformation()

    initializeStoreState()
    initializeCommitMutation()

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

        var signedPDFUrl = deviceInformation.signedPDFUrl || deviceInformation.pdfUrl

        return {
          random: Date.now(),
          deviceName: updateDeviceName(),
          isFullscreen: false,

          isSFPing: false,
          isMerging: false,
          isRecording: false,
          enableRecord: deviceInformation.enableRecord,
          signatureContent: {},
          fingerprintContent: {},
          videoContent: {},
          sfpContent: {},
          pdfContent: {},

          iframeKey: nanoid(),
          signedPDFUrl: signedPDFUrl,

          realtimePreviewImage: '',

          formModel: {
            username: '',
            fontSize: getFontSize(),
            textColor: getTextColor()
          },

          formRules: {
            username: [{ required: true, message: '请填写签名信息' }]
          },

          isVisibleForTextSignature: false,
          isVisibleForPreviewVideo: true,
          isVisibleForViewVideo: false,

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
        canIndependentSignature: function() {
          var deviceName = this.deviceName

          return DEVICE_INDEPENDENT_SIGNATURE_LISTS.includes(deviceName)
        },
        canIndependentFingerprint: function() {
          var deviceName = this.deviceName

          return DEVICE_INDEPENDENT_FINGERPRINT_LISTS.includes(deviceName)
        },
        isWithPDF: function() {
          var deviceName = this.deviceName

          return DEVICE_WITH_PDF_LISTS.includes(deviceName)
        },
        isWithSFP: function() {
          var deviceName = this.deviceName

          return DEVICE_WITH_SFP_LISTS.includes(deviceName)
        },
        isWithVideo: function() {
          var deviceName = this.deviceName

          return DEVICE_WITH_VIDEO_LISTS.includes(deviceName)
        },
        needPreviewVideo: function() {
          var deviceName = this.deviceName

          return DEVICE_NEED_PREVIEW_VIDEO_LISTS.includes(deviceName)
        },
        needManualMergeSFP: function() {
          var deviceName = this.deviceName

          return DEVICE_MANUAL_MERGE_SFP_LISTS.includes(deviceName)
        },
        hasSignatureContent: function() {
          var signatureContent = this.signatureContent

          return lodash.isPlainObject(signatureContent) && !lodash.isEmpty(signatureContent)
        },
        hasFingerprintContent: function() {
          var fingerprintContent = this.fingerprintContent

          return lodash.isPlainObject(fingerprintContent) && !lodash.isEmpty(fingerprintContent)
        },
        hasVideoContent: function() {
          var videoContent = this.videoContent

          return lodash.isPlainObject(videoContent) && !lodash.isEmpty(videoContent)
        },
        hasSFPContent: function() {
          var sfpContent = this.sfpContent

          return lodash.isPlainObject(sfpContent) && !lodash.isEmpty(sfpContent)
        },
        hasPDFContent: function() {
          var pdfContent = this.pdfContent

          return lodash.isPlainObject(pdfContent) && !lodash.isEmpty(pdfContent)
        },
        hasFullSFP: function() {
          var hasSFPContent = this.hasSFPContent
          var hasSignatureContent = this.hasSignatureContent
          var hasFingerprintContent = this.hasFingerprintContent

          return hasSFPContent && hasSignatureContent && hasFingerprintContent
        },
        hasSignatureStampInformation: function() {
          var hasSFPContent = this.hasSFPContent
          var hasSignatureContent = this.hasSignatureContent
          var hasFingerprintContent = this.hasFingerprintContent

          return hasSFPContent || hasSignatureContent || hasFingerprintContent
        },
        hasSFPVideoContent: function() {
          var hasVideoContent = this.hasVideoContent
          var hasSignatureStampInformation = this.hasSignatureStampInformation

          return hasVideoContent || hasSignatureStampInformation
        },
        hasPDFVideoContent: function() {
          var hasPDFContent = this.hasPDFContent
          var hasVideoContent = this.hasVideoContent

          return hasPDFContent || hasVideoContent
        },
        hasSFPPDFContent: function() {
          var hasSFPVideoContent = this.hasSFPVideoContent
          var hasPDFVideoContent = this.hasPDFVideoContent

          return hasSFPVideoContent || hasPDFVideoContent
        },
        pdfInformation: function() {
          var pdfContent = this.pdfContent
          var videoContent = this.videoContent

          return { pdfContent: pdfContent, videoContent: videoContent }
        },
        sfpInformation: function() {
          var sfpContent = this.sfpContent
          var videoContent = this.videoContent
          var signatureContent = this.signatureContent
          var fingerprintContent = this.fingerprintContent

          return {
            sfpContent: sfpContent,
            videoContent: videoContent,
            signatureContent: signatureContent,
            fingerprintContent: fingerprintContent
          }
        },
        sfpFinalInformation: function() {
          var pdfContent = this.pdfContent
          var sfpContent = this.sfpContent
          var videoContent = this.videoContent
          var signatureContent = this.signatureContent
          var fingerprintContent = this.fingerprintContent

          return {
            pdfContent: pdfContent,
            sfpContent: sfpContent,
            videoContent: videoContent,
            signatureContent: signatureContent,
            fingerprintContent: fingerprintContent
          }
        },
        canConfirm: function() {
          var isPDFJSMode = this.isPDFJSMode
          var hasPDFContent = this.hasPDFContent
          var allowEmptyConfirm = this.allowEmptyConfirm
          var hasSignatureStampInformation = this.hasSignatureStampInformation

          return isPDFJSMode || hasPDFContent || allowEmptyConfirm || hasSignatureStampInformation
        },
        canSignature: function() {
          var isSFPing = this.isSFPing
          var canOperate = this.canOperate
          var canIndependentSignature = this.canIndependentSignature

          return !isSFPing && canOperate && canIndependentSignature
        },
        canFingerprint: function() {
          var isSFPing = this.isSFPing
          var canOperate = this.canOperate
          var canIndependentFingerprint = this.canIndependentFingerprint

          return !isSFPing && canOperate && canIndependentFingerprint
        },
        canSignPDF: function() {
          var isSFPing = this.isSFPing
          var isWithPDF = this.isWithPDF
          var canOperate = this.canOperate

          return !isSFPing && isWithPDF && canOperate
        },
        canSFP: function() {
          var isSFPing = this.isSFPing
          var isWithSFP = this.isWithSFP
          var canOperate = this.canOperate

          return !isSFPing && isWithSFP && canOperate
        },
        canMerge: function() {
          var isMerging = this.isMerging
          var hasSignatureContent = this.hasSignatureContent
          var hasFingerprintContent = this.hasFingerprintContent

          return !isMerging && hasSignatureContent && hasFingerprintContent
        },
        canMergeSFP: function() {
          var canMerge = this.canMerge
          var needManualMergeSFP = this.needManualMergeSFP

          return canMerge && needManualMergeSFP
        },
        needShowSFP: function() {
          var isWithSFP = this.isWithSFP
          var hasSignatureContent = this.hasSignatureContent
          var hasFingerprintContent = this.hasFingerprintContent

          return isWithSFP || (hasSignatureContent && hasFingerprintContent)
        },
        needShowPDF: function() {
          var pdfUrl = this.pdfUrl

          return !!pdfUrl
        },
        isPDFJSMode: function() {
          var needShowPDF = this.needShowPDF
          var needShowSignPDF = this.needShowSignPDF

          return needShowPDF && !needShowSignPDF
        },
        needShowSignPDF: function() {
          var isWithPDF = this.isWithPDF
          var needShowPDF = this.needShowPDF

          return isWithPDF && needShowPDF && !forceUsePDFJS
        },
        needShowFingerprint: function() {
          var hasFingerprintContent = this.hasFingerprintContent
          var canIndependentFingerprint = this.canIndependentFingerprint

          return hasFingerprintContent || canIndependentFingerprint
        },
        canRecord: function() {
          var canOperate = this.canOperate
          var isRecording = this.isRecording
          var isWithVideo = this.isWithVideo

          return !isRecording && isWithVideo && canOperate
        },
        canShowVideo: function() {
          var videoCount = this.videoCount
          var isWithVideo = this.isWithVideo
          var hasVideoContent = this.hasVideoContent

          isWithVideo = true

          return !!videoCount && isWithVideo && hasVideoContent
        },
        canPreviewVideo: function() {
          var needPreviewVideo = this.needPreviewVideo
          var realtimePreviewImage = this.realtimePreviewImage

          return needPreviewVideo && !!realtimePreviewImage
        },
        isLoading: function() {
          var isSFPing = this.isSFPing

          return !!isSFPing
        },
        pdfUrl: function() {
          var deviceInformation = getDeviceInformation()

          return deviceInformation.pdfUrl || ''
        },
        iframeSrc: function() {
          var needShowPDF = this.needShowPDF
          var signedPDFUrl = this.signedPDFUrl
          var needShowSignPDF = this.needShowSignPDF

          if (!needShowPDF) return ''

          var deviceInformation = getDeviceInformation()

          deviceInformation = lodash.merge({}, deviceInformation, { enableSFP: !needShowSignPDF })

          return WindowQueryString.generatePDFJSURL(signedPDFUrl, deviceInformation, pdfjsUrl)
        },
        deviceControlStyle: function() {
          var needShowPDF = this.needShowPDF

          var deviceControlStyle = {}

          if (!needShowPDF) return deviceControlStyle

          deviceControlStyle.left = '248px'

          return deviceControlStyle
        },
        formStyle: function() {
          var formModel = this.formModel

          var fontSize = formModel && formModel.fontSize
          var textColor = formModel && formModel.textColor

          fontSize = getFontSize(fontSize)
          textColor = getTextColor(textColor)

          return {
            '--signature-font-size': fontSize + 'px',
            '--signature-text-color': textColor,
          }
        },
        rowHeight: function() {
          var canShowVideo = this.canShowVideo

          return canShowVideo ? '50%' : '100%'
        },
        rowStyle: function() {
          var rowHeight = this.rowHeight

          return { height: rowHeight }
        },
        columnCount: function() {
          var needShowSFP = this.needShowSFP
          var needShowFingerprint = this.needShowFingerprint

          var columnCount = 1

          if (needShowSFP) columnCount++
          if (needShowFingerprint) columnCount++

          return columnCount
        },
        columnSpan: function() {
          var columnCount = this.columnCount

          var columnSpan = 24 / columnCount

          return columnSpan
        },
        videoKeyLists: function() {
          var videoContent = this.videoContent

          var videoKeyLists = lodash.keys(videoContent)

          videoKeyLists = videoKeyLists.filter(function(key) {
            return VIDEO_URL_KEY_REGEXP.test(key) && !!videoContent[key]
          })

          return videoKeyLists
        },
        videoCount: function() {
          var videoKeyLists = this.videoKeyLists

          var videoCount = videoKeyLists.length

          return videoCount
        },
        videoSpan: function() {
          var videoCount = this.videoCount || 1

          var videoSpan = 24 / videoCount

          return videoSpan
        },
        fullscreenText: function() {
          var isFullscreen = this.isFullscreen

          return isFullscreen ? '退出全屏' : '开启全屏'
        },
        recordText: function() {
          var isRecording = this.isRecording

          return isRecording ? '结束录制' : '开始录制'
        },
        recordType: function() {
          var isRecording = this.isRecording

          return isRecording ? 'danger' : 'primary'
        },
      },
      watch: {
        deviceName: function(val, oldVal) {
          updateDeviceName(val)
        },
        needPreview: function(val, oldVal) {
          val = !!val

          this.needPreview = val

          if (!val) return

          this.$nextTick(function() {
            updateViewerJs()
          })
        },
        isVisibleForTextSignature: function(val, oldVal) {
          var isSFPing = this.isSFPing

          val = !!val

          this.isVisibleForTextSignature = val && !isSFPing
        },
        isVisibleForViewVideo: function(val, oldVal) {
          var canShowVideo = this.canShowVideo

          val = !!val

          this.isVisibleForViewVideo = val && canShowVideo
        },
        isSFPing: function(val, oldVal) {
          if (!lodash.isBoolean(val)) {
            this.isSFPing = !!val

            return
          }

          if (val) handshakeModelEmit(SFP_STARTED_EVENT)
          else handshakeModelEmit(SFP_ENDED_EVENT)
        },
        enableRecord: {
          immediate: true,
          handler: function(val, oldVal) {
            val = !!val

            this.enableRecord = val

            updateDeviceInformation({ enableRecord: val })
          }
        },
        isWithVideo: {
          immediate: true,
          handler: function(val, oldVal) {
            if (val) return

            this.enableRecord = false
          }
        },
        'formModel.fontSize': {
          immediate: true,
          handler: function(val, oldVal) {
            var formModel = this.formModel

            if (!isValidFontSize(val)) {
              val = getFontSize()

              lodash.set(formModel, 'fontSize', val)

              return
            }

            updateDeviceInformation({ fontSize: val })
          }
        },
        'formModel.textColor': {
          immediate: true,
          handler: function(val, oldVal) {
            var formModel = this.formModel

            if (!isValidTextColor(val)) {
              val = getTextColor()

              lodash.set(formModel, 'textColor', val)

              return
            }

            updateDeviceInformation({ textColor: val })
          }
        },
        pdfContent: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            fixSFPPDFKey(val, PDF_KEY, 'pdfContent')
          }
        },
        videoContent: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            fixSFPPDFKey(val, VIDEO_KEY, 'videoContent')
          }
        },
        sfpContent: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            fixSFPPDFKey(val, SFP_KEY, 'sfpContent')
          }
        },
        signatureContent: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            var isWithSFP = this.isWithSFP

            if (lodash.isEmpty(val) && !isWithSFP) this.sfpContent = {}

            fixSFPPDFKey(val, SFP_KEY, 'signatureContent')
          }
        },
        fingerprintContent: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            var isWithSFP = this.isWithSFP

            if (lodash.isEmpty(val) && !isWithSFP) this.sfpContent = {}

            fixSFPPDFKey(val, SFP_KEY, 'fingerprintContent')
          }
        },
        pdfInformation: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            isFinished = false
            hasDirtyData = true

            stagingCurrentData({ pdfInformation: val })
          }
        },
        sfpInformation: {
          deep: true,
          immediate: true,
          handler: function(val, oldVal) {
            isFinished = false
            hasDirtyData = true

            var canMerge = this.canMerge
            var isWithSFP = this.isWithSFP
            var needPreview = this.needPreview
            var hasSFPContent = this.hasSFPContent

            if (appInstance && canMerge && (!isWithSFP || !hasSFPContent)) {
              mergeSFP()
            }

            stagingCurrentData({ sfpInformation: val })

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
              handshake = initializePostmate('#signPDFIframe', val, !handshake)
            })
          }
        }
      },
      components: {
        ChromePicker: VueColor.Chrome,
        SketchPicker: VueColor.Sketch,
        CompactPicker: VueColor.Compact
      },
      created: function() {
        this.DEVICE_OPTIONS = DEVICE_OPTIONS
        this.FONT_SIZE_LISTS = FONT_SIZE_LISTS
        this.TEXT_COLOR_LISTS = TEXT_COLOR_LISTS
      },
      mounted: function() {
        initializeViewerJs(void 0, this)
        initializeDraggabilly(void 0, this)
      },
      methods: {
        commandHandler: function() {},
        resethHandler: function(needFullRecovery) {
          resetSFPVideoContent(true, needFullRecovery)
        },
        sfpHandler: function(needRecord) {
          invokeSFP(needRecord)
        },
        signatureHandler: function(needRecord) {
          invokeSignature(needRecord)
        },
        fingerprintHandler: function(needRecord, needContinueRead) {
          collectFingerprint(needRecord, needContinueRead)
        },
        signPDFHandler: function(needRecord) {
          var pdfUrl = this.pdfUrl
          var enableRecord = this.enableRecord

          needRecord = needRecord == null ? enableRecord : !!needRecord

          signPDF(pdfUrl, needRecord)
        },
        getPDFSFPListHandler: function() {
          getPDFSFPLists()
        },
        recordHandler: function() {
          startRecord(true)
        },
        mergeSFPHandler: function() {
          mergeSFP()
        },
        textSignatureHandler: function() {
          var isSFPing = this.isSFPing

          this.isVisibleForTextSignature = !isSFPing
        },
        previewVideoHandler: function() {
          var canPreviewVideo = this.canPreviewVideo
          var isVisibleForPreviewVideo = this.isVisibleForPreviewVideo

          if (isVisibleForPreviewVideo) this.isVisibleForPreviewVideo = false
          else this.isVisibleForPreviewVideo = canPreviewVideo
        },
        viewVideoHandler: function() {
          var canShowVideo = this.canShowVideo
          var isVisibleForViewVideo = this.isVisibleForViewVideo

          if (isVisibleForViewVideo) this.isVisibleForViewVideo = false
          else this.isVisibleForViewVideo = canShowVideo
        },
        confirmHandler: function(needReset) {
          var isPDFJSMode = this.isPDFJSMode

          if (isPDFJSMode) getPDFSFPLists()

          emitSFPInformation(needReset)
        },
        cancelHandler: function() {
          handshakeModelEmit(SFP_CANCEL_EVENT)
        },
        refreshHandler: function(needDeleteStagingData, useQueryString) {
          refresh(needDeleteStagingData, useQueryString)
        },
        fullscreenHandler: function() {
          fullScreen()
        },
        sfpErrorHandler: function(key) {
          if (!key) return

          this[key] = {}
        },
        openDeviceHandler: function(needDeleteStagingData, useQueryString) {
          openDevice(needDeleteStagingData, useQueryString)
        },
        closeDeviceHandler: function() {
          closeDevice()
        },
        openDialogHandler: function() {
          var $refs = this.$refs

          var usernameRef = $refs.usernameRef

          if (!usernameRef) return

          usernameRef.focus()

          if (lodash.isFunction(usernameRef.select)) usernameRef.select()
        },
        closeDialogHandler: function() {
          var fontSize = getFontSize()
          var textColor = getTextColor()

          this.formModel = {
            username: '',
            fontSize: fontSize,
            textColor: textColor
          }
        },
        cancelDialogHandler: function() {
          this.isVisibleForTextSignature = false
        },
        confirmDialogHandler: function() {
          var self = this

          var $refs = this.$refs

          var form = $refs.form

          form.validate(function(isValid) {
            if (!isValid) return

            var formModel = self.formModel

            var username = formModel.username

            self.isVisibleForTextSignature = false

            generateTextSignature(username)
          })
        },
        openDialogForViewVideoHandler: function() {},
        closeDialogForViewVideoHandler: function() {},
        closeDialogForPreviewVideoHandler: function() {
          this.isVisibleForPreviewVideo = false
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

    var isSFPing = appInstance.isSFPing
    var isMerging = appInstance.isMerging
    var isRecording = appInstance.isRecording
    var enableRecord = appInstance.enableRecord
    var signatureContent = appInstance.signatureContent
    var fingerprintContent = appInstance.fingerprintContent
    var videoContent = appInstance.videoContent
    var sfpContent = appInstance.sfpContent
    var pdfContent = appInstance.pdfContent

    var iframeKey = appInstance.iframeKey
    var signedPDFUrl = appInstance.signedPDFUrl

    var realtimePreviewImage = appInstance.realtimePreviewImage

    var formModel = appInstance.formModel
    var formRules = appInstance.formRules

    var isVisibleForTextSignature = appInstance.isVisibleForTextSignature
    var isVisibleForPreviewVideo = appInstance.isVisibleForPreviewVideo
    var isVisibleForViewVideo = appInstance.isVisibleForViewVideo

    var needPreview = appInstance.needPreview
    var allowSwitchDevice = appInstance.allowSwitchDevice
    var allowEmptyConfirm = appInstance.allowEmptyConfirm
    var needOperationButton = appInstance.needOperationButton

    // 计算属性
    var canOperate = appInstance.canOperate
    var canIndependentSignature = appInstance.canIndependentSignature
    var canIndependentFingerprint = appInstance.canIndependentFingerprint
    var isWithPDF = appInstance.isWithPDF
    var isWithSFP = appInstance.isWithSFP
    var isWithVideo = appInstance.isWithVideo
    var needPreviewVideo = appInstance.needPreviewVideo
    var needManualMergeSFP = appInstance.needManualMergeSFP
    var hasSignatureContent = appInstance.hasSignatureContent
    var hasFingerprintContent = appInstance.hasFingerprintContent
    var hasVideoContent = appInstance.hasVideoContent
    var hasSFPContent = appInstance.hasSFPContent
    var hasPDFContent = appInstance.hasPDFContent
    var hasFullSFP = appInstance.hasFullSFP
    var hasSignatureStampInformation = appInstance.hasSignatureStampInformation
    var hasSFPVideoContent = appInstance.hasSFPVideoContent
    var hasPDFVideoContent = appInstance.hasPDFVideoContent
    var hasSFPPDFContent = appInstance.hasSFPPDFContent
    var pdfInformation = appInstance.pdfInformation
    var sfpInformation = appInstance.sfpInformation
    var sfpFinalInformation = appInstance.sfpFinalInformation
    var canConfirm = appInstance.canConfirm
    var canSignature = appInstance.canSignature
    var canFingerprint = appInstance.canFingerprint
    var canSignPDF = appInstance.canSignPDF
    var canSFP = appInstance.canSFP
    var canMerge = appInstance.canMerge
    var canMergeSFP = appInstance.canMergeSFP
    var needShowSFP = appInstance.needShowSFP
    var needShowPDF = appInstance.needShowPDF
    var isPDFJSMode = appInstance.isPDFJSMode
    var needShowSignPDF = appInstance.needShowSignPDF
    var needShowFingerprint = appInstance.needShowFingerprint
    var canRecord = appInstance.canRecord
    var canShowVideo = appInstance.canShowVideo
    var canPreviewVideo = appInstance.canPreviewVideo
    var isLoading = appInstance.isLoading
    var pdfUrl = appInstance.pdfUrl
    var iframeSrc = appInstance.iframeSrc
    var deviceControlStyle = appInstance.deviceControlStyle
    var formStyle = appInstance.formStyle
    var rowHeight = appInstance.rowHeight
    var rowStyle = appInstance.rowStyle
    var columnCount = appInstance.columnCount
    var columnSpan = appInstance.columnSpan
    var videoKeyLists = appInstance.videoKeyLists
    var videoCount = appInstance.videoCount
    var videoSpan = appInstance.videoSpan
    var fullscreenText = appInstance.fullscreenText
    var recordText = appInstance.recordText
    var recordType = appInstance.recordType

    var applicationStatus = {
      deviceName: deviceName,
      deviceUsage: deviceUsage,
      isFullscreen: isFullscreen,
      isSFPing: isSFPing,
      isMerging: isMerging,
      isRecording: isRecording,
      enableRecord: enableRecord,
      signatureContent: signatureContent,
      fingerprintContent: fingerprintContent,
      videoContent: videoContent,
      sfpContent: sfpContent,
      pdfContent: pdfContent,
      iframeKey: iframeKey,
      signedPDFUrl: signedPDFUrl,
      realtimePreviewImage: realtimePreviewImage,
      formModel: formModel,
      formRules: formRules,
      isVisibleForTextSignature: isVisibleForTextSignature,
      isVisibleForPreviewVideo: isVisibleForPreviewVideo,
      isVisibleForViewVideo: isVisibleForViewVideo,
      needPreview: needPreview,
      allowSwitchDevice: allowSwitchDevice,
      allowEmptyConfirm: allowEmptyConfirm,
      needOperationButton: needOperationButton,
      canOperate: canOperate,
      canIndependentSignature: canIndependentSignature,
      canIndependentFingerprint: canIndependentFingerprint,
      isWithPDF: isWithPDF,
      isWithSFP: isWithSFP,
      isWithVideo: isWithVideo,
      needPreviewVideo: needPreviewVideo,
      needManualMergeSFP: needManualMergeSFP,
      hasSignatureContent: hasSignatureContent,
      hasFingerprintContent: hasFingerprintContent,
      hasVideoContent: hasVideoContent,
      hasSFPContent: hasSFPContent,
      hasPDFContent: hasPDFContent,
      hasFullSFP: hasFullSFP,
      hasSignatureStampInformation: hasSignatureStampInformation,
      hasSFPVideoContent: hasSFPVideoContent,
      hasPDFVideoContent: hasPDFVideoContent,
      hasSFPPDFContent: hasSFPPDFContent,
      pdfInformation: pdfInformation,
      sfpInformation: sfpInformation,
      sfpFinalInformation: sfpFinalInformation,
      canConfirm: canConfirm,
      canSignature: canSignature,
      canFingerprint: canFingerprint,
      canSignPDF: canSignPDF,
      canSFP: canSFP,
      canMerge: canMerge,
      canMergeSFP: canMergeSFP,
      needShowSFP: needShowSFP,
      needShowPDF: needShowPDF,
      isPDFJSMode: isPDFJSMode,
      needShowSignPDF: needShowSignPDF,
      needShowFingerprint: needShowFingerprint,
      canRecord: canRecord,
      canShowVideo: canShowVideo,
      canPreviewVideo: canPreviewVideo,
      isLoading: isLoading,
      pdfUrl: pdfUrl,
      iframeSrc: iframeSrc,
      deviceControlStyle: deviceControlStyle,
      formStyle: formStyle,
      rowHeight: rowHeight,
      rowStyle: rowStyle,
      columnCount: columnCount,
      columnSpan: columnSpan,
      videoKeyLists: videoKeyLists,
      videoCount: videoCount,
      videoSpan: videoSpan,
      fullscreenText: fullscreenText,
      recordText: recordText,
      recordType: recordType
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
      var fontSize = getFontSize()
      var textColor = getTextColor()

      var deviceInformation = getDeviceInformation(useQueryString)

      deviceInformation = lodash.merge({}, deviceInformation, {
        fontSize: fontSize,
        textColor: textColor,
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

  // 获取 签捺信息
  function getSFPInformation(needReset, needDeleteStagingData) {
    needReset = needReset === true
    needDeleteStagingData = needDeleteStagingData !== false

    var sfpInformation = {}
    var pdfInformation = {}

    if (appInstance) {
      pdfUrl = appInstance.pdfUrl

      sfpInformation = appInstance.sfpInformation
      pdfInformation = appInstance.pdfInformation

      if (needReset) {
        if (pdfUrl) {
          appInstance.pdfContent = {}
          appInstance.videoContent = {}
        } else {
          appInstance.sfpContent = {}
          appInstance.videoContent = {}
          appInstance.signatureContent = {}
          appInstance.fingerprintContent = {}
        }
      }
    }

    var sfpPDFInformation = fixSFPPDFInformation(sfpInformation, pdfInformation)

    sfpInformation = sfpPDFInformation.sfpInformation
    pdfInformation = sfpPDFInformation.pdfInformation

    var pdfContent = pdfInformation.pdfContent
    var videoContent = pdfInformation.videoContent

    var sfpContent = sfpInformation.sfpContent
    var signatureContent = sfpInformation.signatureContent
    var fingerprintContent = sfpInformation.fingerprintContent

    var predictedContent = {}

    if (sfpContent.base64) {
      predictedContent = sfpContent
      predictedContent.predictedKey = 'sfpContent'
    } else if (fingerprintContent.base64) {
      predictedContent = fingerprintContent
      predictedContent.predictedKey = 'fingerprintContent'
    } else if (signatureContent.base64) {
      predictedContent = signatureContent
      predictedContent.predictedKey = 'signatureContent'
    }

    var result = {
      deviceName: deviceName,
      deviceUsage: deviceUsage,
      sfpInformation: sfpInformation,
      pdfInformation: pdfInformation,
      pdfContent: pdfContent,
      videoContent: videoContent,
      predictedContent: predictedContent,
      sfpContent: sfpContent,
      signatureContent: signatureContent,
      fingerprintContent: fingerprintContent
    }

    handshakeModelEmit(SFP_CONFIRM_EVENT, result)

    if (needDeleteStagingData) {
      isFinished = true
      hasDirtyData = false

      deleteStagingData()
    }

    return result
  }

  function emitSFPInformation(needReset, needDeleteStagingData) {
    return getSFPInformation(needReset, needDeleteStagingData)
  }

  // 设置 签捺信息
  function setSFPInformation(sfpInformation, allowFullRecovery) {
    allowFullRecovery = allowFullRecovery == null ? needFullRecovery : !!allowFullRecovery

    var pdfInformation = lodash.get(sfpInformation, 'pdfInformation', {})

    sfpInformation = lodash.get(sfpInformation, 'sfpInformation', sfpInformation)

    var sfpPDFInformation = fixSFPPDFInformation(sfpInformation, pdfInformation)

    sfpInformation = sfpPDFInformation.sfpInformation
    pdfInformation = sfpPDFInformation.pdfInformation

    stagingCurrentData({ sfpInformation: sfpInformation, pdfInformation: pdfInformation }, void 0, true)

    if (!appInstance) return

    var pdfUrl = appInstance.pdfUrl

    if (pdfUrl || allowFullRecovery) {
      appInstance.pdfContent = pdfInformation.pdfContent
      appInstance.videoContent = pdfInformation.videoContent
    }

    if (!pdfUrl || allowFullRecovery) {
      appInstance.sfpContent = sfpInformation.sfpContent
      appInstance.videoContent = sfpInformation.videoContent
      appInstance.signatureContent = sfpInformation.signatureContent
      appInstance.fingerprintContent = sfpInformation.fingerprintContent
    }
  }

  // 修正 签捺、PDF键
  function fixSFPPDFKey(content, action, contentKey) {
    var validKeyLists = SFP_KEY_LISTS

    if (action === PDF_KEY) validKeyLists = PDF_KEY_LISTS
    else if (action === VIDEO_KEY) validKeyLists = VIDEO_KEY_REGEXP

    if (!lodash.isPlainObject(content)) {
      if (appInstance && lodash.has(appInstance, contentKey)) appInstance[contentKey] = {}

      return
    } else if (lodash.isEmpty(content)) return

    var keyLists = lodash.keys(content)

    if (lodash.isArray(validKeyLists)) keyLists = lodash.difference(keyLists, validKeyLists)
    else if (lodash.isRegExp(validKeyLists)) {
      keyLists = keyLists.filter(function(key) {
        return !validKeyLists.test(key)
      })
    }

    keyLists.forEach(function(key) {
      delete content[key]
    })
  }

  // 修正 签捺、PDF信息 null {} {sfpInformation, pdfInformation}
  function fixSFPPDFInformation(sfpInformation, pdfInformation, needSFPPDFInformation) {
    needSFPPDFInformation = needSFPPDFInformation !== false

    sfpInformation = fixSFPInformation(sfpInformation)
    pdfInformation = fixPDFInformation(pdfInformation)

    if (lodash.has(pdfInformation, 'pdfUrl')) {
      pdfInformation = { pdfContent: pdfInformation, videoContent: {} }
    }

    if (
      !lodash.has(sfpInformation, 'sfpContent') ||
      !lodash.has(sfpInformation, 'videoContent') ||
      !lodash.has(sfpInformation, 'signatureContent') ||
      !lodash.has(sfpInformation, 'fingerprintContent')
    ) {
      sfpInformation = {}
    }

    var sfpPDFInformation = {}

    if (needSFPPDFInformation || !lodash.isEmpty(sfpInformation) || !lodash.isEmpty(pdfInformation)) {
      sfpInformation.sfpContent = fixSFPInformation(sfpInformation.sfpContent, void 0, true)
      sfpInformation.videoContent = fixVideoInformation(sfpInformation.videoContent)
      sfpInformation.signatureContent = fixSFPInformation(sfpInformation.signatureContent, void 0, true)
      sfpInformation.fingerprintContent = fixSFPInformation(sfpInformation.fingerprintContent, void 0, true)

      pdfInformation.pdfContent = fixPDFInformation(pdfInformation.pdfContent, void 0, true)
      pdfInformation.videoContent = fixVideoInformation(pdfInformation.videoContent)

      sfpPDFInformation = { sfpInformation: sfpInformation, pdfInformation: pdfInformation }
    } else sfpPDFInformation = {}

    if (!lodash.isEmpty(sfpPDFInformation)) {
      sfpPDFInformation.deviceName = deviceName
      sfpPDFInformation.deviceUsage = deviceUsage

      return sfpPDFInformation
    }

    return needSFPPDFInformation ? sfpPDFInformation : null
  }

  // 修正 签捺信息 null {} {base64} {sfpContent}
  function fixSFPInformation(sfpInformation, needSFPInformation, isRecursion) {
    // isRecursion = isRecursion === true
    needSFPInformation = needSFPInformation !== false

    if (!lodash.isPlainObject(sfpInformation)) sfpInformation = {}

    var sfpContent = sfpInformation.sfpContent
    var videoContent = sfpInformation.videoContent
    var signatureContent = sfpInformation.signatureContent
    var fingerprintContent = sfpInformation.fingerprintContent

    var base64 = ''
    var blob = sfpInformation.blob || null
    var base64Bmp = sfpInformation.base64Bmp || ''
    var base64Image = sfpInformation.image || sfpInformation.base64 || ''
    var fingerprintBase64 = sfpInformation.fingerprintBase64 || ''

    var isSingleFingerprint = !!fingerprintBase64 && base64Image !== fingerprintBase64

    if (
      isRecursion === null ||
      (
        isRecursion !== true &&
        lodash.has(sfpInformation, 'sfpContent') &&
        lodash.has(sfpInformation, 'videoContent') &&
        lodash.has(sfpInformation, 'signatureContent') &&
        lodash.has(sfpInformation, 'fingerprintContent')
      )
    ) {
      sfpContent = fixSFPInformation(sfpContent, void 0, true)
      videoContent = fixVideoInformation(videoContent)
      signatureContent = fixSFPInformation(signatureContent, void 0, true)
      fingerprintContent = fixSFPInformation(fingerprintContent, void 0, true)

      if (
        needSFPInformation ||
        !lodash.isEmpty(sfpContent) ||
        !lodash.isEmpty(videoContent) ||
        !lodash.isEmpty(signatureContent) ||
        !lodash.isEmpty(fingerprintContent)
      ) {
        sfpInformation = {
          sfpContent: sfpContent,
          videoContent: videoContent,
          signatureContent: signatureContent,
          fingerprintContent: fingerprintContent
        }
      } else sfpInformation = {}
    } else {
      base64 = String(base64Image || '').replace(CustomValidator.BASE64_URL_REGEXP, '')

      if (base64) {
        if (!CustomValidator.BASE64_URL_REGEXP.test(base64Bmp)) {
          base64Bmp = 'data:image/bmp;base64,' + base64
        }

        if (!CustomValidator.BASE64_URL_REGEXP.test(base64Image)) {
          base64Image = 'data:image/png;base64,' + base64
        }

        sfpInformation = { blob: blob, base64: base64, base64Bmp: base64Bmp, base64Image: base64Image }
      } else sfpInformation = {}
    }

    if (!lodash.isEmpty(sfpInformation)) {
      sfpInformation.deviceName = deviceName
      sfpInformation.deviceUsage = deviceUsage

      return sfpInformation
    }

    return needSFPInformation ? sfpInformation : null
  }

  // 修正 PDF信息 null {} {pdfUrl} {pdfContent}
  function fixPDFInformation(pdfInformation, needPDFInformation, isRecursion) {
    // isRecursion = isRecursion === true
    needPDFInformation = needPDFInformation !== false

    if (!lodash.isPlainObject(pdfInformation)) pdfInformation = {}

    var pdfContent = pdfInformation.pdfContent
    var videoContent = pdfInformation.videoContent

    var pdfUrl = pdfInformation.pdfUrl || pdfInformation.previewURL || ''
    var pdfFile = pdfInformation.pdfFile || null
    var pdfBlob = pdfInformation.pdfBlob || pdfInformation.blob || null
    var pdfBase64 = pdfInformation.pdfBase64 || pdfInformation.signedPDFBase64 || ''

    if (
      isRecursion === null ||
      (isRecursion !== true && (lodash.has(pdfInformation, 'pdfContent') && lodash.has(pdfInformation, 'videoContent')))
    ) {
      pdfContent = fixPDFInformation(pdfContent, void 0, true)
      videoContent = fixVideoInformation(videoContent)

      if (needPDFInformation || !lodash.isEmpty(pdfContent) || !lodash.isEmpty(videoContent)) {
        pdfInformation = { pdfContent: pdfContent, videoContent: videoContent }
      } else pdfInformation = {}
    } else {
      // TODO pdfUrl pdfBlob pdfBase64
      if (pdfUrl || pdfFile instanceof File || pdfBlob instanceof Blob || pdfBase64) {
        if (pdfFile instanceof File) {
          if (!(pdfBlob instanceof Blob)) pdfBlob = new Blob([pdfFile])
        } else if (pdfBlob instanceof Blob) pdfFile = new File([pdfBlob], nanoid() + '.pdf')

        if (!(pdfBlob instanceof Blob)) pdfBlob = null
        if (!(pdfFile instanceof File)) pdfFile = null

        pdfInformation = { pdfUrl: pdfUrl, pdfFile: pdfFile, pdfBlob: pdfBlob, pdfBase64: pdfBase64 }
      } else pdfInformation = {}
    }

    if (!lodash.isEmpty(pdfInformation)) {
      pdfInformation.deviceName = deviceName
      pdfInformation.deviceUsage = deviceUsage

      return pdfInformation
    }

    return needPDFInformation ? pdfInformation : null
  }

  // 修正 视频信息 null {} {videoUrl}
  function fixVideoInformation(videoInformation, needVideoInformation) {
    needVideoInformation = needVideoInformation !== false

    if (!lodash.isPlainObject(videoInformation)) videoInformation = {}

    var _videoInformation = {}

    function unifyBlobFile(index, type, item, key, aliasIndex) {
      var isAlias = aliasIndex != null

      var blob = null
      var file = null

      var blobKey = 'video' + index + 'Blob'
      var fileKey = 'video' + index + 'File'
      var aliasKey = 'video' + index + type

      if (isAlias) {
        blobKey = 'video' + aliasIndex + 'Blob'
        fileKey = 'video' + aliasIndex + 'File'
        aliasKey = 'video' + aliasIndex + type
      }

      if (type === 'Blob' || type === 'File') {
        if (type === 'Blob') {
          if (isAlias) {
            blob = _videoInformation[blobKey] || item
            file = _videoInformation[fileKey] || item
          } else {
            blob = item
            file = videoInformation[fileKey]
          }
        } else {
          if (isAlias) {
            blob = _videoInformation[blobKey] || item
            file = _videoInformation[fileKey] || item
          } else {
            file = item
            blob = videoInformation[blobKey]
          }
        }

        if (file instanceof File) {
          if (!(blob instanceof Blob)) blob = new Blob([file])
        } else if (blob instanceof Blob) file = new File([blob], nanoid() + '.mp4')

        if (!(blob instanceof Blob)) blob = null
        if (!(file instanceof File)) file = null

        if (type === 'Blob') item = blob
        else item = file

        _videoInformation[blobKey] = blob
        _videoInformation[fileKey] = file
      }

      if (isAlias) _videoInformation[aliasKey] = _videoInformation[aliasKey] || item
      else _videoInformation[key] = item

      return { item: item, blob: blob, file: file }
    }

    // TODO videoUrl video0Url video1Url ... videoFile video0File video1File ... videoBlob video0Blob video1Blob ... videoBase64 video0Base64 video1Base64 ...
    lodash.forEach(videoInformation, function(item, key) {
      var _key = VIDEO_KEY_MAP[key] || key

      if (!VIDEO_KEY_REGEXP.test(_key)) return

      var matches = String(_key).match(VIDEO_KEY_REGEXP)

      var index = matches[1]
      var type = matches[2]

      if (VIDEO_INDEX_LISTS.includes(index)) {
        VIDEO_INDEX_LISTS.forEach(function(i) {
          if (i === index) return

          unifyBlobFile(index, type, item, _key, i)
        })
      }

      unifyBlobFile(index, type, item, _key)
    })

    videoInformation = _videoInformation

    if (!lodash.isEmpty(videoInformation)) {
      videoInformation.deviceName = deviceName
      videoInformation.deviceUsage = deviceUsage

      return videoInformation
    }

    return needVideoInformation ? videoInformation : null
  }

  // 暂存 当前数据
  function stagingCurrentData(currentData, needIncludeInput, isForce) {
    isForce = isForce === true

    if (isForce) {
      hasDirtyData = false

      local.remove(DEVICE_STAGING_DATA_KEY)
    }

    return getStagingData(needIncludeInput).then(function(result) {
      var _stagingData = result

      if (!lodash.isPlainObject(currentData)) currentData = {}

      var _sfpInformation = currentData.sfpInformation
      var _pdfInformation = currentData.pdfInformation

      _sfpInformation = fixSFPInformation(_sfpInformation, false, null)
      _pdfInformation = fixPDFInformation(_pdfInformation, false, null)

      if (!isForce && appInstance) {
        if (lodash.isEmpty(_sfpInformation)) _sfpInformation = appInstance.sfpInformation
        if (lodash.isEmpty(_pdfInformation)) _pdfInformation = appInstance.pdfInformation
      }

      _sfpInformation = fixSFPInformation(_sfpInformation, false, null)
      _pdfInformation = fixPDFInformation(_pdfInformation, false, null)

      if (isForce || !lodash.isEmpty(_sfpInformation)) _stagingData.sfpInformation = _sfpInformation
      if (isForce || !lodash.isEmpty(_pdfInformation)) _stagingData.pdfInformation = _pdfInformation

      _sfpInformation = _stagingData.sfpInformation
      _pdfInformation = _stagingData.pdfInformation

      var sfpPDFInformation = fixSFPPDFInformation(_sfpInformation, _pdfInformation)

      _sfpInformation = sfpPDFInformation.sfpInformation
      _pdfInformation = sfpPDFInformation.pdfInformation

      _stagingData.sfpInformation = _sfpInformation
      _stagingData.pdfInformation = _pdfInformation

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

        var _sfpInformation = _stagingData.sfpInformation
        var _pdfInformation = _stagingData.pdfInformation

        _sfpInformation = fixSFPInformation(_sfpInformation, false, null)
        _pdfInformation = fixPDFInformation(_pdfInformation, false, null)

        if (!hasStagingData && needIncludeInput) {
          if (lodash.isEmpty(_sfpInformation)) _sfpInformation = sfpInformation
          if (lodash.isEmpty(_pdfInformation)) _pdfInformation = pdfInformation
        }

        var sfpPDFInformation = fixSFPPDFInformation(_sfpInformation, _pdfInformation)

        _sfpInformation = sfpPDFInformation.sfpInformation
        _pdfInformation = sfpPDFInformation.pdfInformation

        _stagingData.sfpInformation = _sfpInformation
        _stagingData.pdfInformation = _pdfInformation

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

      var pdfUrl = appInstance.pdfUrl

      var sfpInformation = result.sfpInformation
      var pdfInformation = result.pdfInformation

      var sfpPDFInformation = fixSFPPDFInformation(sfpInformation, pdfInformation)

      sfpInformation = sfpPDFInformation.sfpInformation
      pdfInformation = sfpPDFInformation.pdfInformation

      if (pdfUrl || needFullRecovery) {
        appInstance.pdfContent = pdfInformation.pdfContent
        appInstance.videoContent = pdfInformation.videoContent
      }

      if (!pdfUrl || needFullRecovery) {
        appInstance.sfpContent = sfpInformation.sfpContent
        appInstance.videoContent = sfpInformation.videoContent
        appInstance.signatureContent = sfpInformation.signatureContent
        appInstance.fingerprintContent = sfpInformation.fingerprintContent
      }

      return result
    })
  }

  // 删除 暂存数据
  function deleteStagingData() {
    return db.removeItem(DEVICE_STAGING_DATA_KEY).then(function(result) {
      hasDirtyData = false

      local.remove(DEVICE_STAGING_DATA_KEY)

      stagingData = { sfpInformation: sfpInformation, pdfInformation: pdfInformation }

      return result
    })
  }

  // 保存 设备信息
  function saveDeviceInformation(needIncludeCache) {
    needIncludeCache = needIncludeCache === true || !isValidAliasName

    var fontSize = getFontSize(queryString.fontSize)
    var textColor = getTextColor(queryString.textColor)

    var _deviceInformation = lodash.cloneDeep(queryString)

    if (needIncludeCache) _deviceInformation = getDeviceInformation(true)

    _deviceInformation = lodash.merge({}, _deviceInformation, {
      fontSize: fontSize,
      textColor: textColor,
      deviceName: deviceName
    })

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
      { enableRecord: enableRecord },
      destination,
      source,
      { deviceName: deviceName },
      function(destValue, srcValue, key, dest, src, stack) {
        if (!lodash.isArray(destValue) && !lodash.isArray(srcValue)) return

        return lodash.isFunction(srcValue) ? srcValue : lodash.cloneDeep(srcValue)
      }
    )

    var _enableRecord = _deviceInformation.enableRecord
    _enableRecord = _enableRecord == null ? enableRecord : !FALSITY_REGEXP.test(_enableRecord)

    _deviceInformation.enableRecord = _enableRecord

    deviceInformation = _deviceInformation

    return _deviceInformation
  }

  // 恢复 设备信息
  function restoreDeviceInformation(needIncludeInput) {
    var _deviceInformation = getDeviceInformation(needIncludeInput)

    if (!appInstance) return _deviceInformation

    appInstance.enableRecord = _deviceInformation.enableRecord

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

    var element = $refs.deviceContentSFPArea

    if (!element) return viewerJsInstance

    element = element.$el || element

    viewerJsInstance = new Viewer(element, DEFAULT_VIEWERJS_OPTIONS)

    return viewerJsInstance
  }

  function updateViewerJs() {
    initializeViewerJs()

    if (viewerJsInstance instanceof Viewer) viewerJsInstance.update()
  }

  function initializeDraggabilly(refKey, app) {
    app = appInstance || app
    refKey = refKey || 'deviceControlPreviewVideoDialog'

    var draggabillyInstance = null

    if (!app) return draggabillyInstance

    var $refs = app.$refs

    if (!$refs) return draggabillyInstance

    var element = $refs[refKey]

    if (!element) return draggabillyInstance

    element = element.$el || element

    draggabillyInstance = new Draggabilly(element, {
      handle: '.device-control-dialog-header',
      containment: true
    })

    draggabillyInstance.once('dragStart', function(event, pointer) {
      $(element).css({ right: 'auto' })
    })

    return draggabillyInstance
  }

  function openPreviewVideoDialog() {
    if (!appInstance) return

    var needPreviewVideo = appInstance.needPreviewVideo

    if (!needPreviewVideo) return

    appInstance.isVisibleForPreviewVideo = true
  }

  // 更新 实时预览
  function updateRealtimePreviewUrl(realtimePreviewUrl) {
    realtimePreviewUrl = lodash.trim(realtimePreviewUrl) || ''

    if (!appInstance || !lodash.isString(realtimePreviewUrl)) return

    appInstance.realtimePreviewImage = realtimePreviewUrl
  }

  // 打开 设备
  function openDevice(needDeleteStagingData, useQueryString) {
    return refresh(needDeleteStagingData, useQueryString)
  }

  // 关闭 设备
  function closeDevice() {
    closeSFPBoard()

    if (!deviceInstance) return

    if (
      deviceName === DEVICE_NAME_FOR_HANVON ||
      deviceName === DEVICE_NAME_FOR_ONLY_HANVON ||
      deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO ||
      deviceName === DEVICE_NAME_FOR_YIGUANG ||
      deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
    ) {
      deviceInstance.use()
      deviceInstance.disconnect()
    }

    dealSFPResult(new Error('设备或者服务已关闭，请开启后刷新重试！！！'))
    dealRecordResult(new Error('设备或者服务已关闭，请开启后刷新重试！！！'))

    updateDeviceInstance(null)
  }

  // 打开 签字板
  function openSFPBoard() {
    if (!deviceInstance) return false

    if (deviceName === DEVICE_NAME_FOR_HANVON || deviceName === DEVICE_NAME_FOR_ONLY_HANVON) {
      deviceInstance.initializeDevice()
    } else if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
      // deviceInstance[method]()
    } else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
      // deviceInstance[method]()
    } else if (deviceName === DEVICE_NAME_FOR_YIGUANG) {
      // deviceInstance[method]()
    } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      // deviceInstance[method]()
    }

    return true
  }

  // 关闭 签字板
  function closeSFPBoard() {
    if (!deviceInstance) return null

    if (deviceName === DEVICE_NAME_FOR_HANVON || deviceName === DEVICE_NAME_FOR_ONLY_HANVON) {
      deviceInstance.releaseDevice()
    } else if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
      stopRecord()
    } else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
      stopRecord()
    } else if (deviceName === DEVICE_NAME_FOR_YIGUANG) {
      // deviceInstance[method]()
    } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      stopRecord()
    } else if (deviceName === DEVICE_NAME_FOR_ONLY_ZHIANG_FP || deviceName === DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP) {
      deviceInstance.stopCollectFingerprint()
    }

    return true
  }

  // 调用 签字、捺印
  function invokeSFP(needRecord) {
    if (!DEVICE_WITH_SFP_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持签字捺印联动功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (appInstance && !appInstance.canSFP) {
      return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者设备不支持签字捺印联动功能！！！'))
    }

    return dealSFPProcess(SFP_KEY, needRecord)
  }

  // 调用 签字
  function invokeSignature(needRecord) {
    if (!DEVICE_INDEPENDENT_SIGNATURE_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持独立签字功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (appInstance && !appInstance.canSignature) {
      return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者设备不支持签字功能！！！'))
    }

    return dealSFPProcess(SIGNATURE_KEY, needRecord)
  }

  // 采集 指纹
  function collectFingerprint(needRecord, needContinueRead) {
    if (!DEVICE_INDEPENDENT_FINGERPRINT_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持独立捺印功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (appInstance && !appInstance.canFingerprint) {
      return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者设备不支持捺印功能！！！'))
    }

    return dealSFPProcess(FINGERPRINT_KEY, needRecord, needContinueRead)
  }

  // 处理 签字、捺印 流程
  function dealSFPProcess(action, needRecord, needContinueRead) {
    needRecord = needRecord === true

    var method = ''

    if (action === SIGNATURE_KEY) {
      method = 'invokeSignature'
    } else if (action === FINGERPRINT_KEY) {
      method = 'collectFingerprint'

      if (deviceName === DEVICE_NAME_FOR_ONLY_ZHIANG_FP || deviceName === DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP) {
        method = 'startCollectFingerprint'
      }
    } else if (action === SFP_KEY) {
      method = 'invokeSFP'
    }

    if (!deviceInstance || !lodash.isFunction(deviceInstance[method])) {
      return Promise.reject(new Error('设备尚未初始化，或者尚未实现 ' + method + ' 方法！！！'))
    }

    dealSFPProcess.currentAction = action

    var options = void 0
    var enableRecord = needRecord
    var recordPromise = Promise.resolve()

    // TODO 是否真的需要自动开启录制，有待考虑，实践出真知
    // if (appInstance) enableRecord = enableRecord || appInstance.enableRecord

    if (enableRecord && DEVICE_WITH_VIDEO_LISTS.includes(deviceName)) recordPromise = startRecord()

    return recordPromise.then(function(result) {
      if (appInstance) appInstance.isSFPing = true

      if (deviceName === DEVICE_NAME_FOR_HANVON || deviceName === DEVICE_NAME_FOR_ONLY_HANVON) {
        options = { image: { imageWidth: 0, imageHeight: 0 } }

        deviceInstance[method](options)
      } else if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
        deviceInstance[method](options)
      } else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
        return deviceInstance[method](options)
          .then(function(result) {
            return dealSFPResult(result, action)
          })
          .finally(function(result) {
            if (appInstance) appInstance.isSFPing = false
          })
      } else if (deviceName === DEVICE_NAME_FOR_YIGUANG) {
        deviceInstance[method](options)
      } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
        deviceInstance[method](options)
      } else if (deviceName === DEVICE_NAME_FOR_ONLY_ZHIANG_FP || deviceName === DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP) {
        options = {}

        return deviceInstance[method](options, needContinueRead)
          .then(function(result) {
            const data = result.data

            return dealSFPResult(data, action)
          })
          .finally(function(result) {
            if (appInstance) appInstance.isSFPing = false
          })
      }

      return new Promise(function(resolve, reject) {
        dealSFPResult.reject = reject
        dealSFPResult.resolve = resolve
      })
    })
  }

  // 处理 签字、捺印 结果
  function dealSFPResult(sfpResult, action) {
    var isPDF = action === PDF_KEY
    var result = sfpResult

    console.log('dealSFPResult', result)

    var reject = dealSFPResult.reject
    var resolve = dealSFPResult.resolve

    delete dealSFPResult.reject
    delete dealSFPResult.resolve

    delete dealSFPProcess.currentAction

    if (!lodash.isFunction(reject)) reject = lodash.noop
    if (!lodash.isFunction(resolve)) resolve = lodash.noop

    if (appInstance) appInstance.isSFPing = false

    if (isPDF) sfpResult = fixPDFInformation(sfpResult)
    else sfpResult = fixSFPInformation(sfpResult)

    if (lodash.isEmpty(sfpResult) || result instanceof Error) {
      reject(result)

      return sfpResult
    }

    sfpResult.deviceName = deviceName
    sfpResult.deviceUsage = deviceUsage
    sfpResult.deviceAction = action

    var _sfpResult = lodash.merge({}, result, sfpResult)

    resolve(_sfpResult)

    if (isPDF) handshakeModelEmit(SFP_PDF_EVENT, _sfpResult)
    else {
      if (action === SIGNATURE_KEY) handshakeModelEmit(SIGNATURE_EVENT, _sfpResult)
      else if (action === FINGERPRINT_KEY) handshakeModelEmit(FINGERPRINT_EVENT, _sfpResult)
      else if (action === SFP_KEY) handshakeModelEmit(SIGNATURE_FINGERPRINT_EVENT, _sfpResult)

      handshakeModelEmit(SFP_RESULT_EVENT, _sfpResult)
    }

    if (!appInstance) return _sfpResult

    if (action === SIGNATURE_KEY) {
      appInstance.signatureContent = sfpResult
    } else if (action === FINGERPRINT_KEY) {
      appInstance.fingerprintContent = sfpResult
    } else if (action === SFP_KEY) {
      appInstance.sfpContent = sfpResult
    } else if (isPDF) {
      appInstance.pdfContent = sfpResult

      appInstance.signedPDFUrl = sfpResult.pdfUrl
    }

    return _sfpResult
  }

  // 异步 处理 签字、捺印 结果
  function asyncDealSFPResult(previewUrl, action) {
    var error = null
    var promise = null

    if (!deviceInstance || !previewUrl) {
      error = new Error('设备尚未初始化，或者预览地址不存在！！！')

      dealSFPResult(error, action)

      return Promise.reject(error)
    }

    var urlKey = 'pdfUrl'
    var blobKey = 'pdfBlob'
    var needBase64 = false

    if (SFP_TYPE_LISTS.includes(action)) {
      urlKey = 'base64'
      blobKey = 'blob'
      needBase64 = true
    }

    if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO || deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      if (needBase64) {
        promise = CanvasFamily.getImageBlobCanvas(previewUrl).then(function(result) {
          delete result.canvas
          delete result.context

          dealSFPResult(result, action)

          return result
        })
      } else {
        promise = deviceInstance.getFileStream(previewUrl).then(function(blob) {
          var result = {}

          result[urlKey] = previewUrl
          result[blobKey] = blob

          dealSFPResult(result, action)

          return result
        })
      }
    }

    if (!promise) return Promise.resolve(null)

    promise = promise
      .then(function(result) {
        if (action !== PDF_KEY && lodash.isFunction(deviceInstance.deleteHTTPFile)) {
          deviceInstance.deleteHTTPFile(previewUrl)
        }

        return result
      })
      .catch(function(error) {
        dealSFPResult(error, action)

        return Promise.reject(error)
      })

    return promise
  }

  // 合并 签字、捺印
  function mergeSFP(sfpImageContent) {
    var signatureBase64Image = lodash.get(sfpImageContent, 'signatureBase64Image')
    var fingerprintBase64Image = lodash.get(sfpImageContent, 'fingerprintBase64Image')

    var isValidBase64Image = CustomValidator.BASE64_URL_REGEXP.test(signatureBase64Image) && CustomValidator.BASE64_URL_REGEXP.test(fingerprintBase64Image)

    if (!appInstance && !isValidBase64Image) return Promise.reject(new Error('应用尚未实例化！！！'))

    var canMerge = lodash.get(appInstance, 'canMerge', false)
    var isMerging = lodash.get(appInstance, 'isMerging', false)
    var signatureContent = lodash.get(appInstance, 'signatureContent', {})
    var fingerprintContent = lodash.get(appInstance, 'fingerprintContent', {})

    if (isMerging) return Promise.reject(new Error('签字捺印合并中，请耐心稍等！！！'))

    if (!canMerge && !isValidBase64Image) return Promise.reject(new Error('尚不满足合并需求，缺少签字或者捺印信息！！！'))

    if (!isValidBase64Image) {
      signatureBase64Image = signatureContent.base64Image
      fingerprintBase64Image = fingerprintContent.base64Image
    }

    var signaturePromise = CanvasFamily.getImageCanvas(signatureBase64Image)
    var fingerprintPromise = CanvasFamily.getImageCanvas(fingerprintBase64Image)

    if (appInstance) appInstance.isMerging = true

    return Promise.all([signaturePromise, fingerprintPromise])
      .then(function(result) {
        var signature = result[0]
        var fingerprint = result[1]

        var signatureX = 0
        var signatureY = 0
        var signatureWidth = signature.width
        var signatureHeight = signature.height

        var fingerprintX = 0
        var fingerprintY = 0
        var fingerprintWidth = fingerprint.width
        var fingerprintHeight = fingerprint.height

        var maxWidth = Math.max(signatureWidth, fingerprintWidth)
        var maxHeight = Math.max(signatureHeight, fingerprintHeight)

        if (maxWidth > signatureWidth) {
          signatureX = (maxWidth - signatureWidth) / 2
        } else if (maxWidth > fingerprintWidth) {
          fingerprintX = (maxWidth - fingerprintWidth) / 2
        }

        if (maxHeight > signatureHeight) {
          signatureY = (maxHeight - signatureHeight) / 2
        } else if (maxHeight > fingerprintHeight) {
          fingerprintY = (maxHeight - fingerprintHeight) / 2
        }

        return mergeImages(
          [
            { src: signatureBase64Image, x: signatureX, y: signatureY },
            { src: fingerprintBase64Image, x: fingerprintX, y: fingerprintY }
          ],
          {
            format: 'image/png',
            quality: 0.96,
            crossOrigin: 'Anonymous'
          }
        ).then(function(result) {
          var base64 = result.replace(CustomValidator.BASE64_URL_REGEXP, '')

          result = { base64: result, base64Image: result }

          dealSFPResult(result, SFP_KEY)

          return result
        })
      })
      .finally(function() {
        if (appInstance) appInstance.isMerging = false
      })
  }

  // 生成 文本签字
  function generateTextSignature(text, options) {
    if (appInstance) {
      if (appInstance.isSFPing) return Promise.reject(new Error('设备正忙，请耐心等待当前操作完成！！！'))
      else appInstance.isSFPing = true
    }

    if (options == null || lodash.isBoolean(options)) {
      options = { fontSize: getFontSize(options), textColor: getTextColor(options) }
    } else if (lodash.isPlainObject(options)) {
      options = lodash.merge({ fontSize: getFontSize(), textColor: getTextColor() }, options)
    }

    return CanvasFamily
      .textToCanvas(text, options)
      .then(function(result) {
        delete result.canvas
        delete result.context

        result = fixSFPInformation(result)

        dealSFPResult(result, SIGNATURE_KEY)

        return result
      })
      .catch(function(error) {
        dealSFPResult(error, SIGNATURE_KEY)

        return Promise.reject(error)
      })
  }

  // 重置 签捺相关操作内容
  function resetSFPVideoContent(useInnerTip, needFullRecovery) {
    useInnerTip = useInnerTip === true

    if (!useInnerTip || !appInstance) return void setSFPInformation({}, needFullRecovery)

    appInstance.$confirm('你确定要重置签字、捺印以及相关视频吗？', '温馨提示', {
      type: 'success',
      center: true,
      showClose: false,
      lockScroll: true,
      roundButton: false,
      distinguishCancelAndClose: true
    }).then(function(action) {
      setSFPInformation({}, needFullRecovery)
    })
  }

  // 获取 字体大小
  function getFontSize(fontSize, isRecursion) {
    if (lodash.isBoolean(fontSize)) {
      isRecursion = fontSize
      fontSize = void 0
    }

    fontSize = +fontSize
    isRecursion = isRecursion === true

    if (isValidFontSize(fontSize)) return fontSize

    if (!isRecursion && appInstance) {
      fontSize = +lodash.get(appInstance.formModel, 'fontSize')

      return getFontSize(fontSize, true)
    }

    var deviceInformation = getDeviceInformation()

    fontSize = +deviceInformation.fontSize || DEFAULT_FONT_SIZE

    if (isValidFontSize(fontSize)) return fontSize

    fontSize = DEFAULT_FONT_SIZE

    return fontSize
  }

  // 是否有效 字体大小
  function isValidFontSize(fontSize) {
    var fontSizeItem = FONT_SIZE_LISTS.find(function(item) {
      return item.value === fontSize
    })

    return !!fontSizeItem
  }

  // 获取 文本颜色
  function getTextColor(textColor, isRecursion) {
    if (lodash.isBoolean(textColor)) {
      isRecursion = textColor
      textColor = void 0
    }

    isRecursion = isRecursion === true

    var color = tinycolor(textColor)

    if (color.isValid()) return color.toHexString()

    if (!isRecursion && appInstance) {
      textColor = lodash.get(appInstance.formModel, 'textColor')

      return getTextColor(textColor, true)
    }

    var deviceInformation = getDeviceInformation()

    textColor = deviceInformation.textColor || DEFAULT_TEXT_COLOR

    if (!isValidTextColor(textColor)) textColor = DEFAULT_TEXT_COLOR

    color = tinycolor(textColor)

    return color.toHexString()
  }

  // 是否有效 文本颜色
  function isValidTextColor(textColor) {
    var color = tinycolor(textColor)

    return color.isValid()
  }

  // 开始 录制
  function startRecord(needToggle) {
    needToggle = needToggle === true

    if (!DEVICE_WITH_VIDEO_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持录制功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (appInstance) {
      if (appInstance.isRecording) {
        if (!needToggle) return Promise.resolve(null)

        return stopRecord()
      }

      if (!appInstance.canRecord) {
        return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者设备不支持录制功能！！！'))
      }

      appInstance.isRecording = true
    }

    var promise = Promise.resolve(true)

    if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
      deviceInstance.startRecord()
    } else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
      promise = deviceInstance.startRecord()
    } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      deviceInstance.startRecord()
    }

    return promise
      .then(function(result) {
        return true
      })
      .catch(function(error) {
        if (appInstance) appInstance.isRecording = false

        return Promise.reject(error)
      })
  }

  // 停止 录制
  function stopRecord() {
    if (!DEVICE_WITH_VIDEO_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持录制功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (appInstance && !appInstance.isRecording) return Promise.resolve(null)

    if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
      deviceInstance.stopRecord()
    } else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
      return deviceInstance.stopRecord(true)
        .then(function(result) {
          return dealRecordResult(result)
        })
        .finally(function() {
          if (appInstance) appInstance.isRecording = false
        })
    } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      deviceInstance.stopRecord()
    }

    return new Promise(function(resolve, reject) {
      dealRecordResult.reject = reject
      dealRecordResult.resolve = resolve
    })
  }

  // 处理 录制 结果
  function dealRecordResult(recordResult, isStart) {
    isStart = isStart === true

    recordVideoResult = {}

    var result = recordResult

    console.log('dealRecordResult', result)

    var reject = dealRecordResult.reject
    var resolve = dealRecordResult.resolve

    delete dealRecordResult.reject
    delete dealRecordResult.resolve

    if (!lodash.isFunction(reject)) reject = lodash.noop
    if (!lodash.isFunction(resolve)) resolve = lodash.noop

    if (appInstance && (!isStart || !result || result instanceof Error)) {
      appInstance.isRecording = false
    }

    if (isStart) {
      if (result) {
        if (result instanceof Error) reject(result)
        else resolve(true)
      } else reject(new Error('启动录制失败！！！'))

      return null
    }

    recordResult = fixVideoInformation(recordResult)

    if (lodash.isEmpty(recordResult) || result instanceof Error) {
      reject(result)

      return recordResult
    }

    recordResult.deviceName = deviceName
    recordResult.deviceUsage = deviceUsage

    resolve(recordResult)
    handshakeModelEmit(SFP_VIDEO_EVENT, recordResult)

    if (!appInstance) return recordResult

    appInstance.videoContent = recordResult

    return recordResult
  }

  // 更新 录制视频
  function updateRecordVideo(recordResult) {
    if (!deviceInstance) return void dealRecordVideo()

    var videoNum = lodash.get(recordResult, 'videoNum')
    var previewURL = lodash.get(recordResult, 'previewURL')
    var httpServerPrefix = lodash.get(recordResult, 'httpServerPrefix')

    if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      if (!httpServerPrefix) return void debouncedDealRecordVideo()

      if (videoNum === 'video2') transformURLToBlob(previewURL, 2)
      else if (videoNum === 'video3') transformURLToBlob(previewURL, 3)
      else transformURLToBlob(previewURL)
    }

    debouncedDealRecordVideo()
  }

  // 转换 URL 到 Blob
  function transformURLToBlob(previewUrl, serialNumber, needDealRecordVideo) {
    var action = serialNumber

    if (SFP_PDF_TYPE_LISTS.includes(action)) return asyncDealSFPResult(previewUrl, action)

    serialNumber = Math.max(Number.parseInt(serialNumber, 10) || 0, 0)
    needDealRecordVideo = needDealRecordVideo === true

    if (!deviceInstance || !previewUrl) {
      if (needDealRecordVideo) return dealRecordVideo(action)
      else return null
    }

    if (!lodash.isArray(recordVideoResult.promiseLists)) recordVideoResult.promiseLists = []

    var promise = null
    var promiseLists = recordVideoResult.promiseLists

    if (serialNumber === 0) {
      recordVideoResult.videoUrl = previewUrl
      recordVideoResult.video1Url = recordVideoResult.video1Url || previewUrl

      promise = deviceInstance
        .getFileStream(previewUrl)
        .then(function(blob) {
          recordVideoResult.videoBlob = blob
          recordVideoResult.video1Blob = recordVideoResult.video1Blob || blob

          return blob
        })
    } else {
      recordVideoResult['video' + serialNumber + 'Url'] = previewUrl

      promise = deviceInstance
        .getFileStream(previewUrl)
        .then(function(blob) {
          recordVideoResult['video' + serialNumber + 'Blob'] = blob

          return blob
        })
    }

    promiseLists.push(promise)

    if (needDealRecordVideo) return dealRecordVideo(action)

    return promise
  }

  // 处理 录制视频
  function dealRecordVideo() {
    var promise = Promise.resolve()
    var promiseLists = recordVideoResult.promiseLists

    if (lodash.isArray(promiseLists)) promise = Promise.allSettled(promiseLists)

    return promise.then(function(result) {
      dealRecordResult(recordVideoResult)

      return result
    })
  }

  var debouncedDealRecordVideo = lodash.debounce(dealRecordVideo, 2000, { leading: false, trailing: true })

  // PDF 签字
  function signPDF(pdfUrl, needRecord) {
    if (lodash.isBoolean(pdfUrl)) {
      needRecord = pdfUrl
      pdfUrl = void 0
    }

    needRecord = needRecord === true

    if (!DEVICE_WITH_PDF_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持PDF签字捺印功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (needRecord && (!appInstance || !appInstance.isRecording)) return signPDFWithRecord(pdfUrl)

    if (appInstance) {
      if (!appInstance.canSignPDF) {
        return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者设备不支持PDF签字功能！！！'))
      }

      pdfUrl = pdfUrl || appInstance.pdfUrl
    }

    if (!pdfUrl) return Promise.reject(new Error('请传入有效待签名 PDF 地址！！！'))

    if (appInstance) appInstance.isSFPing = true

    if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
      deviceInstance.signPDF(pdfUrl)
    } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      deviceInstance.signPDF(pdfUrl)
    }

    return new Promise(function(resolve, reject) {
      dealSFPResult.reject = reject
      dealSFPResult.resolve = resolve
    })
  }

  // PDF 签字，附带录像
  function signPDFWithRecord(pdfUrl) {
    if (!DEVICE_WITH_PDF_LISTS.includes(deviceName)) {
      return Promise.reject(new Error('该设备不支持PDF签字捺印功能！！！'))
    }

    if (!deviceInstance) return Promise.reject(new Error('设备尚未初始化，请刷新重试！！！'))

    if (appInstance) {
      if (!appInstance.isWithVideo || appInstance.isRecording) return signPDF(pdfUrl)

      if (!appInstance.canSignPDF) {
        return Promise.reject(new Error('设备正忙，或者尚未初始化，再或者设备不支持PDF签字功能！！！'))
      }

      pdfUrl = pdfUrl || appInstance.pdfUrl
    }

    if (!pdfUrl) return Promise.reject(new Error('请传入有效待签名 PDF 地址！！！'))

    if (appInstance) {
      appInstance.isSFPing = true
      appInstance.isRecording = true
    }

    if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
      deviceInstance.signPDFWithRecord(pdfUrl)
    } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
      deviceInstance.signPDFWithRecord(pdfUrl)
    }

    return new Promise(function(resolve, reject) {
      dealSFPResult.reject = reject
      dealSFPResult.resolve = resolve
    })
  }

  // 初始化 设备
  function initializeDevice() {
    updateDeviceName()

    var _deviceName = void 0
    var _deviceInstance = null

    var CONSTANT = {}
    var DEVICE_NAME_MAP = {}

    var isRecording = false
    var requestPromise = null

    if (
      deviceName === DEVICE_NAME_FOR_HANVON ||
      deviceName === DEVICE_NAME_FOR_ONLY_HANVON ||
      deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO ||
      deviceName === DEVICE_NAME_FOR_XINTU_VIDEO ||
      deviceName === DEVICE_NAME_FOR_YIGUANG ||
      deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO
    ) {
      DEVICE_NAME_MAP = SignatureFP.DEVICE_NAME_ENUM

      _deviceName = DEVICE_NAME_MAP.HANVON

      if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) _deviceName = DEVICE_NAME_MAP.JIEYU
      else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) _deviceName = DEVICE_NAME_MAP.XINTU
      else if (deviceName === DEVICE_NAME_FOR_YIGUANG) _deviceName = DEVICE_NAME_MAP.YIGUANG
      else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) _deviceName = DEVICE_NAME_MAP.GOSUNCN

      _deviceInstance = SignatureFP.getSignatureInstanceByDeviceName(_deviceName, deviceIp, devicePort)

      CONSTANT = _deviceInstance.CONSTANT

      _deviceInstance.use(function(context, next) {
        var result = context.data || {}
        var action = context.action
        var errorCode = context.errorCode
        var messageType = context.messageType
        var operationCode = context.operationCode

        var data = result.data
        var image = result.image
        var base64 = result.base64
        var pdfUrl = result.pdfUrl

        var isSuccess = errorCode === CONSTANT.SUCCESS_CODE

        console.log('context', isSuccess, data, context)

        if (messageType === CONSTANT.MESSAGE_TYPE_OPEN) {
          updateDeviceInstance(_deviceInstance)

          if (!deviceInstance) return

          if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
            if (isNetworkDevice) deviceInstance.setMode(CONSTANT.COMMUNICATION_MODE_NETWORK)
            else deviceInstance.setMode(CONSTANT.COMMUNICATION_MODE_HID)

            // if (isNetworkDevice) deviceInstance.setIP('10.74.127.221')
          }
        }

        if (!deviceInstance) return

        if (
          messageType === CONSTANT.MESSAGE_TYPE_CLOSE ||
          messageType === CONSTANT.MESSAGE_TYPE_FAILURE ||
          (deviceName !== DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO && messageType === CONSTANT.MESSAGE_TYPE_ERROR)
        ) {
          closeDevice()

          _deviceInstance = null

          return
        }

        if (deviceName === DEVICE_NAME_FOR_HANVON || deviceName === DEVICE_NAME_FOR_ONLY_HANVON) {
          if (action === CONSTANT.ESP_SFP_KEY) {
            dealSFPResult(result, SFP_KEY)
          } else if (action === CONSTANT.ESP_SIGNATURE_KEY) {
            dealSFPResult(result, SIGNATURE_KEY)
          } else if (action === CONSTANT.ESP_FINGERPRINT_KEY) {
            dealSFPResult(result, FINGERPRINT_KEY)
          } else if (!isSuccess) {
            if (dealSFPResult.reject) dealSFPResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
            if (dealRecordResult.reject) dealRecordResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
          }
        } else if (deviceName === DEVICE_NAME_FOR_JIEYU_PDF_VIDEO) {
          if (
            operationCode === CONSTANT.START_PREVIEW_CALLBACK ||
            operationCode === CONSTANT.START_PREVIEW_CALLBACK_ONE ||
            operationCode === CONSTANT.START_PREVIEW_CALLBACK_TWO
          ) {
            updateRealtimePreviewUrl(result.base64Image)
          } else if (operationCode === CONSTANT.SIGN_NAME) {
            if (lodash.isPlainObject(base64)) {
              if (CustomValidator.LINK_URL_REGEXP.test(image)) {
                transformURLToBlob(image, SFP_KEY, true)
              } else dealSFPResult(result, SFP_KEY)
            } else if (CustomValidator.LINK_URL_REGEXP.test(base64)) {
              transformURLToBlob(base64, dealSFPProcess.currentAction || SIGNATURE_KEY, true)
            } else dealSFPResult(result, dealSFPProcess.currentAction || SIGNATURE_KEY)
          } else if (operationCode === CONSTANT.READ_FINGERPRINT || operationCode === CONSTANT.READ_FINGERPRINT_EXTENSION) {
            if (CustomValidator.LINK_URL_REGEXP.test(base64)) {
              transformURLToBlob(base64, FINGERPRINT_KEY, true)
            } else dealSFPResult(result, FINGERPRINT_KEY)
          } else if (
            operationCode === CONSTANT.SIGN_PDF ||
            operationCode === CONSTANT.SIGN_PDF_EXTENSION ||
            operationCode === CONSTANT.SIGN_PDF_WITH_RECORD
          ) {
            if (CustomValidator.LINK_URL_REGEXP.test(pdfUrl)) {
              transformURLToBlob(pdfUrl, PDF_KEY, true)
            } else dealSFPResult(result, PDF_KEY)
          } else if (operationCode === CONSTANT.START_RECORD) {
            isRecording = isRecording || isSuccess

            // 20250218 预览有问题的话，可以暂时注释掉
            if (isSuccess) deviceInstance.startPreview()

            if (!isRecording) dealRecordResult(null, true)
          } else if (operationCode === CONSTANT.STOP_RECORD) {
            var recordFilename = deviceInstance.resetRecordFilename()

            deviceInstance.stopPreview()

            if (isSuccess) {
              if (CustomValidator.LINK_URL_REGEXP.test(recordFilename)) {
                transformURLToBlob(recordFilename, void 0, true)
              } else deviceInstance.fileToBase64(recordFilename)
            } else {
              isRecording = false
              dealRecordResult(result)
            }
          } else if (operationCode === CONSTANT.GET_FILE_BASE64) {
            if (isRecording) {
              isRecording = false
              dealRecordResult(result)
            }
          } else if (operationCode === CONSTANT.START_PREVIEW) {
            if (isSuccess) openPreviewVideoDialog()
            else updateRealtimePreviewUrl()
          } else if (operationCode === CONSTANT.STOP_PREVIEW) {
            updateRealtimePreviewUrl()
          } else if (!isSuccess) {
            if (dealSFPResult.reject) dealSFPResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
            if (dealRecordResult.reject) dealRecordResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
          }
        } else if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
          // TODO
        } else if (deviceName === DEVICE_NAME_FOR_YIGUANG) {
          if (action === CONSTANT.INVOKE_SIGNATURE) {
            dealSFPResult(result, SIGNATURE_KEY)
          } else if (action === CONSTANT.COLLECT_FINGERPRINT) {
            dealSFPResult(result, FINGERPRINT_KEY)
          } else if (!isSuccess) {
            if (dealSFPResult.reject) dealSFPResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
            if (dealRecordResult.reject) dealRecordResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
          }
        } else if (deviceName === DEVICE_NAME_FOR_GOSUNCN_PDF_VIDEO) {
          // TODO 待验证
          if (action === CONSTANT.SFP_OK_ACTION) {
            var signatureBase64 = result.signatureBase64
            var fingerprintBase64 = result.fingerprintBase64

            mergeSFP({ signatureBase64Image: signatureBase64, fingerprintBase64Image: fingerprintBase64 })
              .then(function(result) {
                dealSFPResult(result, SFP_KEY)
              })
              .catch(function(error) {
                dealSFPResult(error, SFP_KEY)
              })
          } else if (action === CONSTANT.SIGNATURE_OK_ACTION) {
            dealSFPResult(result, SIGNATURE_KEY)
          } else if (action === CONSTANT.FINGERPRINT_OK_ACTION) {
            dealSFPResult(result, FINGERPRINT_KEY)
          } else if (action === CONSTANT.SFP_PDF_OK_ACTION) {
            var previewURL = result.previewURL

            if (previewURL) transformURLToBlob(previewURL, PDF_KEY, true)
            else dealSFPResult(result, PDF_KEY)
          } else if (action === CONSTANT.RECEIVE_RECORD_ACTION) {
            updateRecordVideo(result)
          } else if (!isSuccess) {
            if (dealSFPResult.reject) dealSFPResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
            if (dealRecordResult.reject) dealRecordResult(new Error('设备调用失败，请重新插拔USB设备，或者刷新重试！！！'))
          }
        }
      })

      if (deviceName === DEVICE_NAME_FOR_XINTU_VIDEO) {
        _deviceInstance.getDeviceStatus()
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
    } else if (deviceName === DEVICE_NAME_FOR_ONLY_ZHIANG_FP || deviceName === DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP) {
      DEVICE_NAME_MAP = FingerprintScanner.DEVICE_NAME_MAP

      _deviceName = DEVICE_NAME_MAP.ZHIANG

      if (deviceName === DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP) _deviceName = DEVICE_NAME_MAP.ZHONGKONG

      _deviceInstance = FingerprintScanner.getFingerprintInstanceByDeviceName(_deviceName, deviceIp, devicePort)

      CONSTANT = _deviceInstance.CONSTANT

      if (deviceName === DEVICE_NAME_FOR_ONLY_ZHIANG_FP) requestPromise = _deviceInstance.getFingerprintImage()
      else if (deviceName === DEVICE_NAME_FOR_ONLY_ZHONGKONG_FP) requestPromise = _deviceInstance.getSystemInformation()

      _deviceInstance.on(CONSTANT.COLLECT_FINGERPRINT_EVENT, function(result) {
        var data = result.data

        dealSFPResult(data, FINGERPRINT_KEY)
      })

      requestPromise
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
    } else _deviceInstance = null

    // updateDeviceInstance(_deviceInstance)
  }

  // 更新 设备实例
  function updateDeviceInstance(clientInstance) {
    if (clientInstance === void 0) clientInstance = deviceInstance
    else if (!lodash.isObjectLike(clientInstance)) clientInstance = null

    deviceInstance = clientInstance

    installPlugin()

    if (appInstance) appInstance.random = Date.now()

    if (isDebugging) window.deviceInstance = deviceInstance
  }

  // PDF start
  // 安装 插件
  function installPlugin(isForce) {
    isForce = isForce === true

    if (!deviceInstance) {
      delete installPlugin.isInstalled

      return false
    }

    var pdfUrl = ''
    var pdfjsSFPListAction = 'signature/setPDFJSSFPLists'

    if (appInstance) pdfUrl = appInstance.needShowPDF
    else pdfUrl = getDeviceInformation().pdfUrl

    if (!pdfUrl) {
      delete installPlugin.isInstalled

      return false
    }

    if (!isForce && installPlugin.isInstalled === true) return true

    installPlugin.isInstalled = true

    var store = { commit: storeCommit }

    var pdfjsPlugin = SignatureFPHelper.sfpFactory(deviceInstance, [pdfjsSFPListAction])
    var signaturePlugin = SignatureFPHelper.sfpFactory(deviceInstance, [
      pdfjsSFPListAction,
      'signature/setSignatureBase64',
      'signature/setFingerprintBase64',
      'signature/setSFPBase64'
    ])

    pdfjsPlugin(store)
    signaturePlugin(store)

    return true
  }

  // 初始化 仓储状态
  function initializeStoreState() {
    storeState = {
      sfpBase64: '',
      pdfjsSFPLists: [],
      signatureBase64: '',
      fingerprintBase64: '',

      realtimePreviewImage: '',

      isPDFSFPing: false,
      pdfPreviewUrl: '',
      videoPreviewUrl: '',
      videoPreviewUrl01: '',
      videoPreviewUrl02: '',
      videoPreviewUrl03: ''
    }

    return storeState
  }

  // 获取 仓储状态
  function getStoreState(needOriginalData) {
    var _storeState = storeState

    if (needOriginalData !== true) _storeState = lodash.cloneDeep(_storeState)

    return _storeState
  }

  // 初始化 提交修改
  function initializeCommitMutation() {
    mutationMap = {
      clearSFPBase64: function(state) {
        state.sfpBase64 = ''
        state.pdfjsSFPLists = []
        state.signatureBase64 = ''
        state.fingerprintBase64 = ''
      },
      setSFPBase64: function(state, base64) {
        base64 = base64 == null ? '' : base64

        state.sfpBase64 = base64
      },
      setPDFJSSFPLists: function(state, pdfjsSFPLists) {
        pdfjsSFPLists = pdfjsSFPLists == null ? [] : pdfjsSFPLists

        if (!lodash.isArray(pdfjsSFPLists)) pdfjsSFPLists = []

        if (lodash.isFunction(getPDFSFPLists.resolve)) {
          getPDFSFPLists.resolve(pdfjsSFPLists)

          clearTimeout(getPDFSFPLists.timerId)

          delete getPDFSFPLists.reject
          delete getPDFSFPLists.resolve
          delete getPDFSFPLists.timerId
        }

        state.pdfjsSFPLists = pdfjsSFPLists
      },
      setSignatureBase64: function(state, base64) {
        base64 = base64 == null ? '' : base64

        state.signatureBase64 = base64
      },
      setFingerprintBase64: function(state, base64) {
        base64 = base64 == null ? '' : base64

        state.fingerprintBase64 = base64
      },
      clearPreview: function(state, isPDFSFPing) {
        isPDFSFPing = isPDFSFPing == null ? false : !!isPDFSFPing

        state.realtimePreviewImage = ''

        state.isPDFSFPing = isPDFSFPing
        state.pdfPreviewUrl = ''
        state.videoPreviewUrl = ''
        state.videoPreviewUrl01 = ''
        state.videoPreviewUrl02 = ''
        state.videoPreviewUrl03 = ''
      },
      clearPDFPreview: function(state, isPDFSFPing) {
        isPDFSFPing = isPDFSFPing == null ? false : !!isPDFSFPing

        state.isPDFSFPing = isPDFSFPing
        state.pdfPreviewUrl = ''
      },
      clearVideoPreview: function(state) {
        state.realtimePreviewImage = ''

        state.videoPreviewUrl = ''
        state.videoPreviewUrl01 = ''
        state.videoPreviewUrl02 = ''
        state.videoPreviewUrl03 = ''
      },
      clearRealtimePreviewImage: function(state) {
        state.realtimePreviewImage = ''
      },
      setRealtimePreviewImage: function(state, realtimePreviewImage) {
        realtimePreviewImage = realtimePreviewImage == null ? '' : realtimePreviewImage

        state.realtimePreviewImage = realtimePreviewImage
      },
      setPDFSFPStatus: function(state, isPDFSFPing) {
        isPDFSFPing = isPDFSFPing == null ? true : !!isPDFSFPing

        state.isPDFSFPing = isPDFSFPing
      },
      setPDFPreviewURL: function(state, pdfPreviewUrl) {
        pdfPreviewUrl = pdfPreviewUrl == null ? '' : pdfPreviewUrl

        state.pdfPreviewUrl = pdfPreviewUrl
      },
      setVideoPreviewURL: function(state, videoPreviewUrl) {
        videoPreviewUrl = videoPreviewUrl == null ? '' : videoPreviewUrl

        state.videoPreviewUrl = videoPreviewUrl
        state.videoPreviewUrl01 = videoPreviewUrl
      },
      setVideoPreviewURL01: function(state, videoPreviewUrl) {
        videoPreviewUrl = videoPreviewUrl == null ? '' : videoPreviewUrl

        state.videoPreviewUrl = videoPreviewUrl
        state.videoPreviewUrl01 = videoPreviewUrl
      },
      setVideoPreviewURL02: function(state, videoPreviewUrl) {
        videoPreviewUrl = videoPreviewUrl == null ? '' : videoPreviewUrl

        state.videoPreviewUrl02 = videoPreviewUrl
      },
      setVideoPreviewURL03: function(state, videoPreviewUrl) {
        videoPreviewUrl = videoPreviewUrl == null ? '' : videoPreviewUrl

        state.videoPreviewUrl03 = videoPreviewUrl
      }
    }

    return mutationMap
  }

  // 提交 仓储数据
  function storeCommit(mutation, data) {
    mutation = String(mutation || '')
    mutation = mutation.split('/')
    mutation = lodash.last(mutation)

    var mutationMethod = lodash.get(mutationMap, mutation)

    if (!lodash.isFunction(mutationMethod)) return false

    mutationMethod(storeState, data)

    if (appInstance) appInstance.random = Date.now()
  }

  // 获取 PDF 签字捺印列表
  function getPDFSFPLists() {
    return new Promise(function(resolve, reject) {
      var isPDFJSMode = false

      if (getPDFSFPLists.timerId) {
        reject(new Error('上次PDF签字捺印功尚未完成，请耐心等待或者刷新重试！！！'))

        return
      }

      if (appInstance) isPDFJSMode = appInstance.isPDFJSMode

      if (!isPDFJSMode) {
        reject(new Error('该设备自带PDF签字捺印功能，无需额外获取流程！！！'))

        return
      }

      var signPDFIframe = document.getElementById('signPDFIframe')

      if (!(signPDFIframe instanceof HTMLIFrameElement)) {
        reject(new Error('PDF签字捺印子页面不存在！！！'))

        return
      }

      getPDFSFPLists.reject = reject
      getPDFSFPLists.resolve = resolve

      getPDFSFPLists.timerId = setTimeout(function(e) {
        if (!getPDFSFPLists.timerId) return

        getPDFSFPLists.timerId = 0

        delete getPDFSFPLists.reject
        delete getPDFSFPLists.resolve
        delete getPDFSFPLists.timerId

        reject(new Error('获取PDF签字捺印超时！！！'))
      }, 3000)

      SignatureFPHelper.getAllSFPImageLists(signPDFIframe)
    }).then(function(result) {
      handshakeModelEmit(SFP_PDFJS_EVENT, result)

      return result
    })
  }
  // PDF end

  // 接口定义 start
  // 上传
  function uploadApi(base64, filename) {
    var data = lodash.merge({ filename: filename, fileName: filename }, uploadData)

    data[fileField] = base64

    if (!data.filename) data.filename = nanoid() +  + '.png'
    if (!data.fileName) data.fileName = nanoid() +  + '.png'

    if (data.filename && !/\.[a-z]{3,5}$/i.test(data.filename)) data.filename = data.filename + '.png'
    if (data.fileName && !/\.[a-z]{3,5}$/i.test(data.fileName)) data.fileName = data.fileName + '.png'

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
  DSW_HANDSHAKE_MODEL.invokeSFP = invokeSFP
  DSW_HANDSHAKE_MODEL.invokeSignature = invokeSignature
  DSW_HANDSHAKE_MODEL.collectFingerprint = collectFingerprint
  DSW_HANDSHAKE_MODEL.generateTextSignature = generateTextSignature
  DSW_HANDSHAKE_MODEL.resetSFPVideoContent = resetSFPVideoContent
  DSW_HANDSHAKE_MODEL.fullscreen = fullScreen
  DSW_HANDSHAKE_MODEL.getSFPInformation = getSFPInformation
  DSW_HANDSHAKE_MODEL.setSFPInformation = setSFPInformation
  DSW_HANDSHAKE_MODEL.getApplicationStatus = getApplicationStatus
  // TODO 以下方法有待考虑是否真的需要暴露给用户使用
  DSW_HANDSHAKE_MODEL.openDevice = openDevice
  DSW_HANDSHAKE_MODEL.closeDevice = closeDevice
  DSW_HANDSHAKE_MODEL.openSFPBoard = openSFPBoard
  DSW_HANDSHAKE_MODEL.closeSFPBoard = closeSFPBoard
  DSW_HANDSHAKE_MODEL.startRecord = startRecord
  DSW_HANDSHAKE_MODEL.stopRecord = stopRecord
  DSW_HANDSHAKE_MODEL.mergeSFP = mergeSFP
  DSW_HANDSHAKE_MODEL.signPDF = signPDF
  DSW_HANDSHAKE_MODEL.signPDFWithRecord = signPDFWithRecord
  DSW_HANDSHAKE_MODEL.getStoreState = getStoreState
  DSW_HANDSHAKE_MODEL.getPDFSFPLists = getPDFSFPLists
  // postmate-iframe end
})
