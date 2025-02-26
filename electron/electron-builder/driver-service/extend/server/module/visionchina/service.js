const path = require('node:path')

const fsExtra = require('fs-extra')

const ref = require('ref-napi')

const dayjs = require('dayjs')
const { fromUint8Array } = require('js-base64')

const trim = require('lodash/trim')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isFunction = require('lodash/isFunction')

const { IS_MAC, IS_LINUX, IS_WINDOWS, arch, platform, platformArch } = require('../../platform-architecture')
const electronLog = require('../../log')
const { getResponseAck } = require('../../helper')

const { CHARSET, copyLicenseFile } = require('../helper')
const { CharArray, UCharArray, readCStringByChinese } = require('../ffi-ref')

const { linkedLibrary, loadLinkLibrary } = require('./linked-library')

const { MAXIMUM_PATH_LENGTH, GENERAL_MEMORY_SIZE } = require('../constant')

const {
  FAILURE_CODE,
  SUCCESS_CODE,
  BMP_DATA_BYTE_LENGTH,
  LINK_LIBRARY_DIRNAME,
  PROTOCOL_TYPE,
  USB_PORT
} = require('./constant')

const moduleService = {}

let result = FAILURE_CODE

let isBusy = !checkLicense()

let isOpened = false

function checkLicense() {
  if (!IS_WINDOWS) return true

  const licensePathUCharArray = new UCharArray(MAXIMUM_PATH_LENGTH)
  const licensePathLengthBuffer = ref.alloc('int', MAXIMUM_PATH_LENGTH)

  result = linkedLibrary.GetLicensePath(licensePathUCharArray.buffer, licensePathLengthBuffer)

  if (result !== SUCCESS_CODE) {
    electronLog.log('GetLicensePath', result)

    return false
  }

  const licensePath = readCStringByChinese(licensePathUCharArray, CHARSET)

  // electronLog.log('readCStringByChinese@GetLicensePath', licensePath)

  if (!licensePath) return false

  return copyLicenseFile(LINK_LIBRARY_DIRNAME, 'license.dat', licensePath)
}

function checkConnectionStatus(responseAck, needResponse = false) {
  const responseJson = getResponseAck(responseAck, null)

  if (isOpened) return true

  if (needResponse) responseJson({}, false, 'PC与华视电子第二代居民身份证阅读器尚未连接，请先连接')
  else return connect(responseAck, void 0, void 0, void 0, false)

  return false
}

function connect(responseAck, params, data, isBinary, needResponse = true) {
  const responseJson = getResponseAck(responseAck, null)

  if (isOpened) {
    responseJson({}, true, 'PC与华视电子第二代居民身份证阅读器已连接，请勿重复操作')

    return true
  }

  if (IS_WINDOWS) result = linkedLibrary.CVR_InitComm(USB_PORT)
  else result = linkedLibrary.CVR_InitComm(ref.NULL, PROTOCOL_TYPE.USB_OTG)

  if (result !== SUCCESS_CODE) {
    if (IS_WINDOWS) {
      if (result === 2) responseJson({}, false, { errorCode: result, message: '端口打开失败' })
      else if (result === 0) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
      else if (result === -1) responseJson({}, false, { errorCode: result, message: '未知错误' })
      else if (result === -2) responseJson({}, false, { errorCode: result, message: '动态库加载失败' })
      else responseJson({}, null, { errorCode: result })

      disconnect()

      return false
    } else if (result !== 2) {
      // if (result === 2) responseJson({}, true, { errorCode: result, message: '重复操作，设备已打开' })
      if (result === 3) responseJson({}, false, { errorCode: result, message: '未识别的协议类型' })
      else if (result === 4) responseJson({}, false, { errorCode: result, message: '打开设备路径文件失败' })
      else if (result === 5) responseJson({}, false, { errorCode: result, message: '设备初始化失败' })
      else if (result === -1) responseJson({}, false, { errorCode: result, message: '未知错误' })
      else responseJson({}, null, { errorCode: result })

      disconnect()

      return false
    }
  }

  result = linkedLibrary.CVR_GetStatus()

  if (result !== SUCCESS_CODE) {
    if (IS_WINDOWS) {
      if (result === -1) responseJson({}, false, { errorCode: result, message: '状态异常' })
      else responseJson({}, null, { errorCode: result })
    } else {
      if (result === 0) responseJson({}, false, { errorCode: result, message: '状态异常' })
      else if (result === 4) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
      else responseJson({}, null, { errorCode: result })
    }

    disconnect()

    return false
  }

  isOpened = true

  if (needResponse) responseJson({}, true, { errorCode: result, message: 'PC与华视电子第二代居民身份证阅读器已连接' })

  return true
}

function readSamID(responseAck, params, data, isBinary) {
  if (!checkConnectionStatus(responseAck)) return false

  const responseJson = getResponseAck(responseAck)

  // 05-03-20200724-0010495759-4123382953
  const samIDCharArray = new CharArray(GENERAL_MEMORY_SIZE)
  const samIDLengthBuffer = ref.alloc('int', GENERAL_MEMORY_SIZE)

  if (IS_WINDOWS) result = linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer)
  else result = linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer, samIDLengthBuffer)

  if (result !== SUCCESS_CODE) {
    if (IS_WINDOWS) {
      if (result === 0) responseJson({}, false, { errorCode: result, message: '读安全模块号失败' })
      else responseJson({}, null, { errorCode: result })
    } else {
      if (result === -2) responseJson({}, false, { errorCode: result, message: '第一个参数分配的内存空间不足或为空指针' })
      else if (result === -1) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
      else if (result === 0) responseJson({}, false, { errorCode: result, message: '读安全模块号失败' })
      else responseJson({}, null, { errorCode: result })
    }

    disconnect()

    return false
  }

  const samID = ref.readCString(samIDCharArray.buffer)

  responseJson({ samID }, true, { errorCode: result, message: '成功读取安全模块号' })

  return samID
}

function readCard(responseAck, params, data, isBinary) {
  if (!checkConnectionStatus(responseAck)) return false

  const responseJson = getResponseAck(responseAck)

  const contentCharArray = new CharArray(BMP_DATA_BYTE_LENGTH)
  const contentUCharArray = new UCharArray(BMP_DATA_BYTE_LENGTH)
  const contentLengthBuffer = ref.alloc('int', BMP_DATA_BYTE_LENGTH)

  const userInformation = {
    name: '',
    username: '',
    foreignerChineseName: '',
    foreignerEnglishName: '',
    standbyEnglishName: '',
    sex: '',
    sexCode: 0,
    gender: '',
    genderCode: 0,
    birthday: '',
    age: 0,
    nation: '',
    nationCode: '',
    cardNo: '',
    oldCardNo: '',
    foreignerOldCardNo: '',
    foreignerOldIDCode: '',
    certType: '',
    certTypeName: '',
    foreignerCertVersion: '',
    passCheckID: '',
    issueNumber: 0,
    address: '',
    appendAddress: '',
    department: '',
    startDate: '',
    endDate: '',
    avatar: null,
    avatarPrefix: 'data:image/bmp;base64,',
    avatarData: [],
    avatarImage: '',
    avatarBase64: '',
    fingerprintData: []
  }

  let isHKMTResidentPermit = false
  let isForeignerPermanentResidence = false
  let isLatestForeignerPermanentResidence = false

  // result = linkedLibrary.CVR_Authenticate()
  result = linkedLibrary.CVR_AuthenticateForNoJudge()

  if (result !== SUCCESS_CODE) {
    if (result === 2) responseJson({}, false, { errorCode: result, message: '寻卡失败' })
    else if (result === 3) responseJson({}, false, { errorCode: result, message: '选卡失败' })
    else if (result === 4) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
    else if (result === 0) responseJson({}, false, { errorCode: result, message: '动态库未加载' })
    else responseJson({}, null, { errorCode: result })

    disconnect()

    return false
  }

  if (IS_WINDOWS) result = linkedLibrary.CVR_Read_Content(1)
  else result = linkedLibrary.CVR_Read_Content(3)

  if (result !== SUCCESS_CODE) {
    if (IS_WINDOWS) {
      if (result === 0) responseJson({}, false, { errorCode: result, message: '错误，读身份证失败' })
      else if (result === 4) responseJson({}, false, { errorCode: result, message: '错误，身份证读卡器未连接' })
      else if (result === 99) responseJson({}, false, { errorCode: result, message: '动态库未加载' })
      else responseJson({}, null, { errorCode: result })
    } else {
      if (result === 0) responseJson({}, false, { errorCode: result, message: '读卡错误' })
      else if (result === 2) responseJson({}, false, { errorCode: result, message: '保存文本信息(./wz.txt)出错' })
      else if (result === 3) responseJson({}, false, { errorCode: result, message: '保存证件照片(./zp.bmp)出错' })
      else if (result === 4) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
      else if (result === 5) responseJson({}, false, { errorCode: result, message: '保存指纹信息(./fp.dat)出错' })
      else responseJson({}, null, { errorCode: result })
    }

    disconnect()

    return false
  }

  // if (IS_WINDOWS) result = linkedLibrary.CVR_Read_FPContent()
  // else result = linkedLibrary.CVR_Read_FPContent(7)

  // if (result !== SUCCESS_CODE) {
  //   if (IS_WINDOWS) {
  //     if (result === 0) responseJson({}, false, { errorCode: result, message: '错误，读身份证失败' })
  //     else if (result === 4) responseJson({}, false, { errorCode: result, message: '错误，身份证读卡器未连接' })
  //     else if (result === 99) responseJson({}, false, { errorCode: result, message: '动态库未加载' })
  //     else responseJson({}, null, { errorCode: result })
  //   } else {
  //     if (result === 0) responseJson({}, false, { errorCode: result, message: '读卡错误' })
  //     else if (result === 2) responseJson({}, false, { errorCode: result, message: '保存文本信息(./wz.txt)出错' })
  //     else if (result === 3) responseJson({}, false, { errorCode: result, message: '保存证件照片(./zp.bmp)出错' })
  //     else if (result === 4) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
  //     else if (result === 5) responseJson({}, false, { errorCode: result, message: '保存指纹信息(./fp.dat)出错' })
  //     else responseJson({}, null, { errorCode: result })
  //   }

  //   disconnect()

  //   return false
  // }

  // electronLog.log('CVR_Read_Content===========================start')

  function invokeLibraryMethod(methodName, key = '', aliasKey = '', isUnsigned = false, hasChinese = true) {
    if (!isFunction(linkedLibrary[methodName])) {
      electronLog.log(`指定方法 ${methodName} 不存在`)

      return false
    }

    if (isBoolean(aliasKey)) {
      isUnsigned = aliasKey
      aliasKey = ''
    } else if (isBoolean(key)) {
      isUnsigned = key
      key = ''
    }

    if (!isString(key)) key = ''

    if (!isString(aliasKey)) aliasKey = ''

    key = trim(key)
    aliasKey = trim(aliasKey)

    ref.set(contentLengthBuffer, 0, BMP_DATA_BYTE_LENGTH)

    if (isUnsigned) result = linkedLibrary[methodName](contentUCharArray.buffer, contentLengthBuffer)
    else result = linkedLibrary[methodName](contentCharArray.buffer, contentLengthBuffer)

    if (result !== SUCCESS_CODE) {
      if (result !== FAILURE_CODE) throw result

      return false
    }

    let content = null

    if (hasChinese) {
      if (isUnsigned) content = readCStringByChinese(contentUCharArray, CHARSET)
      else content = readCStringByChinese(contentCharArray, CHARSET)
    } else {
      if (isUnsigned) content = ref.readCString(contentUCharArray.buffer)
      else content = ref.readCString(contentCharArray.buffer)
    }

    if (key === 'sexCode') {
      if (isUnsigned) content = ref.get(contentUCharArray.buffer, 0, 'uchar')
      else content = ref.get(contentUCharArray.buffer, 0, 'uchar')
    }

    if (key) userInformation[key] = content

    if (aliasKey) userInformation[aliasKey] = content

    if (key === 'certType') {
      if (IS_WINDOWS) {
        isHKMTResidentPermit = content === 'J'
        isForeignerPermanentResidence = content === 'I'
        isLatestForeignerPermanentResidence = content === 'Y'
      } else {
        isHKMTResidentPermit = content === '2'
        isForeignerPermanentResidence = content === '1'
      }
    }

    // if (hasChinese) electronLog.log(`readCStringByChinese@${methodName}`, content)
    // else electronLog.log(`ref.readCString@${methodName}`, content)

    return true
  }

  function updateUserInformation() {
    const {
      name,
      sex,
      sexCode,
      birthday,
      startDate,
      endDate,
      certType,
      avatar,
      avatarPrefix,
      avatarImage,
      avatarBase64
    } = userInformation

    if (isForeignerPermanentResidence || isLatestForeignerPermanentResidence) {
      userInformation.foreignerEnglishName = name
    }

    if (!sexCode) {
      userInformation.sexCode = +(sex === '男')
      userInformation.genderCode = userInformation.sexCode
    }

    const endDateInstance = dayjs(endDate)
    const birthdayDateInstance = dayjs(birthday)

    userInformation.age = dayjs().diff(birthdayDateInstance, 'year')

    userInformation.birthday = birthdayDateInstance.format('YYYY-MM-DD')
    userInformation.startDate = dayjs(startDate).format('YYYY-MM-DD')

    if (endDateInstance.isValid()) userInformation.endDate = endDateInstance.format('YYYY-MM-DD')

    if (IS_WINDOWS) {
      if (certType === '') userInformation.certTypeName = '身份证' // 红
      else if (certType === 'I') userInformation.certTypeName = '外国人永居证' // 蓝
      else if (certType === 'J') userInformation.certTypeName = '港澳台居民居住证' // 绿
      else if (certType === 'Y') userInformation.certTypeName = '新版外国人' // 紫
    } else {
      if (certType === '0') userInformation.certTypeName = '身份证' // 红
      else if (certType === '1') userInformation.certTypeName = '外国人永久居留身份证' // 蓝
      else if (certType === '2') userInformation.certTypeName = '港澳台居民居住证' // 绿
    }

    if (avatarBase64) {
      userInformation.avatarImage = avatarPrefix + avatarBase64
      userInformation.avatar = userInformation.avatarImage
    }

    userInformation.isHKMTResidentPermit = isHKMTResidentPermit
    userInformation.isForeignerPermanentResidence = isForeignerPermanentResidence
    userInformation.isLatestForeignerPermanentResidence = isLatestForeignerPermanentResidence

    // electronLog.log(userInformation)
  }

  try {
    invokeLibraryMethod('GetCertType', 'certType', void 0, true, false)

    invokeLibraryMethod('GetPeopleName', 'name', 'username')
    invokeLibraryMethod('GetPeopleSex', 'sex', 'gender')

    invokeLibraryMethod('GetPeopleIDCode', 'cardNo', void 0, void 0, false)
    invokeLibraryMethod('GetPeopleBirthday', 'birthday', void 0, void 0, false)
    invokeLibraryMethod('GetStartDate', 'startDate', void 0, void 0, false)
    invokeLibraryMethod('GetEndDate', 'endDate')

    if (isHKMTResidentPermit) invokeLibraryMethod('GetPassCheckID', 'passCheckID', void 0, true, false)
    else invokeLibraryMethod('GetPeopleNation', 'nation')

    if (!isLatestForeignerPermanentResidence) invokeLibraryMethod('GetDepartment', 'department')

    if (!isForeignerPermanentResidence && !isLatestForeignerPermanentResidence) {
      invokeLibraryMethod('GetPeopleAddress', 'address')
    }

    if (isHKMTResidentPermit || isLatestForeignerPermanentResidence) {
      // 示例中统一使用的是 Windows 风格调用
      if (IS_WINDOWS) {
        result = linkedLibrary.GetIssuesNum(contentLengthBuffer)

        if (result !== SUCCESS_CODE) throw result

        const issueNumber = contentLengthBuffer.deref()

        userInformation.issueNumber = issueNumber
      } else invokeLibraryMethod('GetIssuesNum', 'issueNumber', void 0, void 0, false)
    }

    // TODO GetFPDate
    if (!isForeignerPermanentResidence && !isLatestForeignerPermanentResidence) {
      ref.set(contentLengthBuffer, 0, BMP_DATA_BYTE_LENGTH)

      result = linkedLibrary.GetFPDate(contentUCharArray.buffer, contentLengthBuffer)

      if (result === SUCCESS_CODE) {
        let fingerprintData = ref.reinterpret(contentUCharArray.buffer, contentLengthBuffer.deref())

        fingerprintData = Buffer.from(fingerprintData)

        // userInformation.fingerprintData = fingerprintData
        userInformation.fingerprintData = Array.from(fingerprintData)
      } else if (result !== FAILURE_CODE) throw result
    }

    // TODO isForeignerPermanentResidence???
    ref.set(contentLengthBuffer, 0, BMP_DATA_BYTE_LENGTH)

    result = linkedLibrary.GetBMPData(contentUCharArray.buffer, contentLengthBuffer)

    // electronLog.log('GetBMPData===', contentLengthBuffer.deref(), contentUCharArray)

    if (result === SUCCESS_CODE) {
      let avatarBmpBuffer = ref.reinterpret(contentUCharArray.buffer, contentLengthBuffer.deref())

      avatarBmpBuffer = Buffer.from(avatarBmpBuffer)

      const avatarBmpUint8Array = new Uint8Array(avatarBmpBuffer)
      const avatarBase64 = fromUint8Array(avatarBmpUint8Array)

      userInformation.avatarBase64 = avatarBase64

      // const filename = path.resolve(path.join(LINK_LIBRARY_DIRNAME, `temp/${dayjs().format('YYYY-MM-DD HH_mm_ss')}.bmp`))

      // fsExtra.ensureFileSync(filename)
      // fsExtra.outputFileSync(filename, avatarBmpBuffer)
    } else if (result !== FAILURE_CODE) throw result


    if (IS_WINDOWS) {
      invokeLibraryMethod('GetSexCode', 'sexCode', 'genderCode', true, false)

      if (!isHKMTResidentPermit) invokeLibraryMethod('GetNationCode', 'nationCode', void 0, true, false)

      if (isForeignerPermanentResidence || isLatestForeignerPermanentResidence) {
        invokeLibraryMethod('GetPeopleChineseName ', 'foreignerChineseName', true)
      }

      if (isForeignerPermanentResidence) {
        invokeLibraryMethod('GetPeopleCertVersion', 'foreignerCertVersion', void 0, true, false)
      }

      if (isLatestForeignerPermanentResidence) {
        invokeLibraryMethod('GetStandbyEName', 'standbyEnglishName', void 0, true, false)
        invokeLibraryMethod('GetOldIDCardNumber', 'foreignerOldCardNo', void 0, true, false)
        invokeLibraryMethod('GetOldForeignerIDCode', 'foreignerOldIDCode', void 0, true, false)
      }
    } else {
      if (isForeignerPermanentResidence) {
        invokeLibraryMethod('GetPeopleChineseName', 'foreignerChineseName')
        invokeLibraryMethod('GetPeopleCertVersion', 'foreignerCertVersion', void 0, false, false)
      }

      invokeLibraryMethod('GetPeopleOldIDCardNumber', 'oldCardNo', void 0, true, false)
    }
  } catch (error) {
    if (result === -2) responseJson({}, false, { errorCode: result, message: '第一个参数分配的内存空间不足或为空指针' })
    else if (result === -1) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
    else if (result === 0) responseJson({}, false, { errorCode: result, message: '失败' })
    else responseJson({}, null, { errorCode: result })

    disconnect()

    return false
  }

  updateUserInformation()

  // electronLog.log('CVR_Read_Content===========================end')

  responseJson(userInformation, '成功读取卡片信息')

  return  userInformation
}

function disconnect(responseAck, params, data, isBinary) {
  const responseJson = getResponseAck(responseAck, null)

  if (!isOpened) {
    responseJson({}, true, 'PC到阅读器的连接早已关闭，请勿重复操作')

    return true
  }

  result = linkedLibrary.CVR_CloseComm()

  if (result === SUCCESS_CODE) {
    isOpened = false

    responseJson({}, true, { errorCode: result, message: '已关闭PC到阅读器的连接' })

    return true
  }

  if (IS_WINDOWS) {
    if (result === 0) responseJson({}, false, { errorCode: result, message: '端口号不合法' })
    else if (result === -1) {
      isOpened = false

      responseJson({}, true, { errorCode: result, message: '端口已经关闭' })

      return true
    } else if (result === -2) responseJson({}, false, { errorCode: result, message: '动态库加载失败' })
    else responseJson({}, null, { errorCode: result })
  } else {
    if (result === 0) responseJson({}, false, { errorCode: result, message: '关闭失败' })
    else if (result === 4) responseJson({}, false, { errorCode: result, message: '未连接读卡器' })
    else responseJson({}, null, { errorCode: result })
  }

  return false
}

exports = module.exports = connect

exports.connect = connect

exports.readSamID = readSamID
exports.readCard = readCard
exports.disconnect = disconnect

exports.moduleService = moduleService

moduleService.connect = connect
moduleService.readSamID = readSamID
moduleService.readCard = readCard
moduleService.disconnect = disconnect
