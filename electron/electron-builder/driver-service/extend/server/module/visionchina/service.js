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

const { copyLicenseFile } = require('../helper')
const {
  decodeByChinese,
  CharArray,
  UCharArray,
  MAXIMUM_PATH_LENGTH,
  GENERAL_MEMORY_SIZE,
  readCString,
  reinterpret,
  readCStringByChinese
} = require('../ffi-ref')

const { linkedLibrary, loadLinkLibrary } = require('./linked-library')

const { FAILURE_CODE, SUCCESS_CODE, BMP_DATA_BYTE_LENGTH, PROTOCOL_TYPE, USB_PORT } = require('./constant')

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
    console.log('GetLicensePath', result)

    return false
  }

  const licensePath = readCStringByChinese(licensePathUCharArray)

  console.log('readCStringByChinese@GetLicensePath', licensePath)

  if (!licensePath) return false

  return copyLicenseFile(__dirname, 'license.dat', licensePath)
}

function open(responseAck, params, data, isBinary) {
  if (IS_WINDOWS) result = linkedLibrary.CVR_InitComm(USB_PORT)
  else result = linkedLibrary.CVR_InitComm(ref.types.NULL, PROTOCOL_TYPE.USB_OTG)

  if (result !== SUCCESS_CODE) {
    console.log('CVR_InitComm', result)

    return false
  }

  result = linkedLibrary.CVR_GetStatus()

  if (result !== SUCCESS_CODE) {
    console.log('CVR_GetStatus', result)

    close()

    return false
  }

  // 05-03-20200724-0010495759-4123382953
  const samIDCharArray = new CharArray(GENERAL_MEMORY_SIZE)
  const samIDLengthBuffer = ref.alloc('int', GENERAL_MEMORY_SIZE)

  if (IS_WINDOWS) result = linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer)
  else result = linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer, samIDLengthBuffer)

  if (result !== SUCCESS_CODE) {
    console.log('CVR_GetSAMID', result)

    return false
  }

  const samID = ref.readCString(samIDCharArray.buffer)

  console.log('ref.readCString@CVR_GetSAMID', samID)
  console.log('deref@samIDLengthBuffer', samIDLengthBuffer.deref())

  const userInformation = read(responseAck, params, data, isBinary)

  close(responseAck, params, data, isBinary)

  responseAck.json(userInformation)
}

function read(responseAck, params, data, isBinary) {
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
    // console.log('CVR_Authenticate', result)
    console.log('CVR_AuthenticateForNoJudge', result)

    return false
  }

  if (IS_WINDOWS) result = linkedLibrary.CVR_Read_Content(1)
  else result = linkedLibrary.CVR_Read_Content(3)

  if (result !== SUCCESS_CODE) {
    console.log('CVR_Read_Content', result)

    return false
  }

  // if (IS_WINDOWS) result = linkedLibrary.CVR_Read_FPContent()
  // else result = linkedLibrary.CVR_Read_FPContent(7)

  // if (result !== SUCCESS_CODE) {
  //   console.log('CVR_Read_FPContent', result)

  //   return false
  // }

  console.log('CVR_Read_Content===========================start')

  function invokeLibraryMethod(methodName, key = '', aliasKey = '', isUnsigned = false, hasChinese = true) {
    if (!isFunction(linkedLibrary[methodName])) {
      console.log(`指定方法 ${methodName} 不存在`)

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
      console.log(methodName, result)

      return false
    }

    let content = null

    if (hasChinese) {
      if (isUnsigned) content = readCStringByChinese(contentUCharArray)
      else content = readCStringByChinese(contentCharArray)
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

    if (hasChinese) console.log(`readCStringByChinese@${methodName}`, content)
    else console.log(`ref.readCString@${methodName}`, content)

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
      userInformation.sexCode = (sex === '女') + 1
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

    // console.log(userInformation)
  }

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
    if (IS_WINDOWS) {
      result = linkedLibrary.GetIssuesNum(contentLengthBuffer)

      if (result !== SUCCESS_CODE) {
        console.log('GetIssuesNum', result)

        return false
      }

      const issueNumber = contentLengthBuffer.deref()

      console.log('deref@GetIssuesNum', issueNumber)

      userInformation.issueNumber = issueNumber
    } else invokeLibraryMethod('GetIssuesNum', 'issueNumber', void 0, void 0, false)
  }

  // TODO GetFPDate
  if (!isForeignerPermanentResidence && !isLatestForeignerPermanentResidence) {
    ref.set(contentLengthBuffer, 0, BMP_DATA_BYTE_LENGTH)

    result = linkedLibrary.GetFPDate(contentUCharArray.buffer, contentLengthBuffer)

    if (result !== SUCCESS_CODE) {
      console.log('GetFPDate', result)

      return false
    }

    let fingerprintData = ref.reinterpret(contentUCharArray.buffer, contentLengthBuffer.deref())

    fingerprintData = Buffer.from(fingerprintData)

    // userInformation.fingerprintData = fingerprintData
    userInformation.fingerprintData = Array.from(fingerprintData)

    console.log('ref.reinterpret@GetFPDate', fingerprintData)
  }

  // TODO isForeignerPermanentResidence???
  ref.set(contentLengthBuffer, 0, BMP_DATA_BYTE_LENGTH)

  result = linkedLibrary.GetBMPData(contentUCharArray.buffer, contentLengthBuffer)

  console.log('GetBMPData===', contentLengthBuffer.deref(), contentUCharArray)

  if (result !== SUCCESS_CODE) {
    console.log('GetBMPData', result)

    return false
  }

  let avatarBmpBuffer = ref.reinterpret(contentUCharArray.buffer, contentLengthBuffer.deref())

  avatarBmpBuffer = Buffer.from(avatarBmpBuffer)

  const avatarBmpUint8Array = new Uint8Array(avatarBmpBuffer)
  const avatarBase64 = fromUint8Array(avatarBmpUint8Array)

  userInformation.avatarBase64 = avatarBase64

  // const filename = path.resolve(path.join(__dirname, `temp/${dayjs().format('YYYY-MM-DD HH_mm_ss')}.bmp`))

  // fsExtra.ensureFileSync(filename)
  // fsExtra.outputFileSync(filename, avatarBmpBuffer)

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

  updateUserInformation()

  console.log('CVR_Read_Content===========================end')

  return  userInformation
}

function close(responseAck, params, data, isBinary) {
  result = linkedLibrary.CVR_CloseComm()

  if (result === SUCCESS_CODE) return true

  console.log('CVR_CloseComm', result)

  return false
}

exports = module.exports = open

exports.open = open

exports.read = read
exports.close = close

exports.moduleService = moduleService

moduleService.open = open
moduleService.read = read
moduleService.close = close
