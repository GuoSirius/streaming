const ref = require('ref-napi')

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

  read()

  close()

  responseAck.json(linkedLibrary)
}

function read() {
  const contentCharArray = new CharArray(BMP_DATA_BYTE_LENGTH)
  const contentUCharArray = new UCharArray(BMP_DATA_BYTE_LENGTH)
  const contentLengthBuffer = ref.alloc('int', BMP_DATA_BYTE_LENGTH)

  const userInformation = {
    name: '',
    username: '',
    sex: '',
    sexCode: 0,
    gender: '',
    genderCode: 0,
    birthday: '',
    age: 0,
    nation: '',
    nationCode: '',
    cardNo: '',
    addresss: '',
    department: '',
    startDate: '',
    endDate: '',
    avatar: null,
    avatarImage: '',
    avatarBase64: '',
  }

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

  function handler(methodName, key = '', aliasKey = '', isUnsigned = false) {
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

    if (isUnsigned) content = readCStringByChinese(contentUCharArray)
    else content = readCStringByChinese(contentCharArray)

    if (key) userInformation[key] = content

    if (aliasKey) userInformation[aliasKey] = content

    if (key === 'sex') {
      userInformation.sexCode = (content === '女') + 1
      userInformation.genderCode = userInformation.sexCode
    }

    console.log(`readCStringByChinese@${methodName}`, content)
  }

  handler('GetPeopleName', 'name', 'username')
  handler('GetPeopleSex', 'sex', 'gender')
  handler('GetPeopleNation', 'nation')
  handler('GetDepartment', 'department')
  handler('GetPeopleAddress', 'address', true)

  console.log('GetPeopleBirthday', linkedLibrary.GetPeopleBirthday(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleBirthday', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleBirthday===', readCString(contentCharArray), ref.readCString(contentCharArray.buffer))

  console.log('GetPeopleIDCode', linkedLibrary.GetPeopleIDCode(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleIDCode', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleIDCode===', readCString(contentCharArray), ref.readCString(contentCharArray.buffer))

  console.log('GetStartDate', linkedLibrary.GetStartDate(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetStartDate', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetStartDate===', readCString(contentCharArray), ref.readCString(contentCharArray.buffer))

  console.log('GetEndDate', linkedLibrary.GetEndDate(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetEndDate', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetEndDate===', readCString(contentCharArray), ref.readCString(contentCharArray.buffer))

  // TODO GetFPDate
  console.log('GetFPDate', linkedLibrary.GetFPDate(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetFPDate', contentLengthBuffer.deref(), contentUCharArray)

  console.log('GetCertType', linkedLibrary.GetCertType(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetCertType', contentLengthBuffer.deref(), contentUCharArray)
  console.log('GetCertType===', readCStringByChinese(contentUCharArray))
  console.log('reinterpret', reinterpret(contentUCharArray, contentLengthBuffer.deref() - 1))

  console.log('GetPassCheckID', linkedLibrary.GetPassCheckID(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetPassCheckID', contentLengthBuffer.deref(), contentUCharArray)
  console.log('GetPassCheckID===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))

  console.log('GetIssuesNum', linkedLibrary.GetIssuesNum(contentLengthBuffer))
  console.log('===GetIssuesNum', contentLengthBuffer.deref())

  // TODO GetBMPData
  console.log('GetBMPData', linkedLibrary.GetBMPData(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetBMPData', contentLengthBuffer.deref(), contentUCharArray)

  if (IS_WINDOWS) {
    console.log('GetPeopleChineseName', linkedLibrary.GetPeopleChineseName(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleChineseName', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetPeopleChineseName===', readCStringByChinese(contentUCharArray))
    console.log('reinterpret', reinterpret(contentUCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetPeopleCertVersion', linkedLibrary.GetPeopleCertVersion(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleCertVersion', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetPeopleCertVersion===', readCStringByChinese(contentUCharArray))
    console.log('reinterpret', reinterpret(contentUCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetSexCode', linkedLibrary.GetSexCode(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetSexCode', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetSexCode===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))

    console.log('GetNationCode', linkedLibrary.GetNationCode(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetNationCode', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetNationCode===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))

    console.log('GetOldIDCardNumber', linkedLibrary.GetOldIDCardNumber(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetOldIDCardNumber', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetOldIDCardNumber===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))

    console.log('GetStandbyEName', linkedLibrary.GetStandbyEName(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetStandbyEName', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetStandbyEName===', readCStringByChinese(contentUCharArray))
    console.log('reinterpret', reinterpret(contentUCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetOldForeignerIDCode', linkedLibrary.GetOldForeignerIDCode(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetOldForeignerIDCode', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetOldForeignerIDCode===', readCStringByChinese(contentUCharArray))
    console.log('reinterpret', reinterpret(contentUCharArray, contentLengthBuffer.deref() - 1))
  } else {
    console.log('GetPeopleChineseName', linkedLibrary.GetPeopleChineseName(contentCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleChineseName', contentLengthBuffer.deref(), contentCharArray)
    console.log('GetPeopleChineseName===', readCStringByChinese(contentCharArray))
    console.log('reinterpret', reinterpret(contentCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetPeopleCertVersion', linkedLibrary.GetPeopleCertVersion(contentCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleCertVersion', contentLengthBuffer.deref(), contentCharArray)
    console.log('GetPeopleCertVersion===', readCStringByChinese(contentCharArray))
    console.log('reinterpret', reinterpret(contentCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetPeopleOldIDCardNumber', linkedLibrary.GetPeopleOldIDCardNumber(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleOldIDCardNumber', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetPeopleOldIDCardNumber===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))
  }

  console.log(userInformation)

  console.log('CVR_Read_Content===========================end')
}

function close() {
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
