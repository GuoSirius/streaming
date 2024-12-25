const ref = require('ref-napi')

const { IS_MAC, IS_LINUX, IS_WINDOWS, arch, platform, platformArch } = require('../../platform-architecture')

const { copyLicenseFile } = require('../helper')
const {
  decodeByGB2312,
  CharArray,
  UCharArray,
  MAXIMUM_PATH_LENGTH,
  GENERAL_MEMORY_SIZE,
  readCString,
  reinterpretByGB2312,
  readCStringByGB2312
} = require('../ffi-ref')

const { linkedLibrary, loadLinkLibrary } = require('./linked-library')

const { BMP_DATA_BYTE_LENGTH, PROTOCOL_TYPE } = require('./constant')

const moduleService = {}

let isBusy = !checkLicense()

function open(responseAck, params, data, isBinary) {
  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  if (IS_WINDOWS) console.log('CVR_InitComm', linkedLibrary.CVR_InitComm(1001))
  else console.log('CVR_InitComm', linkedLibrary.CVR_InitComm(ref.types.NULL, PROTOCOL_TYPE.USB_OTG))

  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  // 05-03-20200724-0010495759-4123382953
  const samIDCharArray = new CharArray(GENERAL_MEMORY_SIZE)
  const samIDLengthBuffer = ref.alloc('int')

  if (IS_WINDOWS) console.log('CVR_GetSAMID', linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer))
  else console.log('CVR_GetSAMID', linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer, samIDLengthBuffer))

  console.log('samIDCharArray===========================start')
  console.log('samIDLengthBuffer', samIDLengthBuffer.deref())
  console.log('ref.readCString', ref.readCString(samIDCharArray.buffer))
  console.log('readCString', readCString(samIDCharArray, samIDLengthBuffer.deref()))
  console.log('reinterpretByGB2312', reinterpretByGB2312(samIDCharArray, samIDLengthBuffer.deref() -1 ))
  console.log('readCStringByGB2312', readCStringByGB2312(samIDCharArray))
  console.log(samIDCharArray.ref().deref())
  console.log(ref.getType(samIDCharArray))
  console.log('samIDCharArray===========================end')

  console.log('CVR_Authenticate', linkedLibrary.CVR_Authenticate())
  console.log('CVR_AuthenticateForNoJudge', linkedLibrary.CVR_AuthenticateForNoJudge())

  read()

  close()

  responseAck.json(linkedLibrary)
}

function read() {
  console.log('CVR_Read_Content===========================start')

  // if (IS_WINDOWS) console.log('CVR_Read_Content', linkedLibrary.CVR_Read_Content(1))
  // else console.log('CVR_Read_Content', linkedLibrary.CVR_Read_Content(3))

  if (IS_WINDOWS) console.log('CVR_Read_FPContent', linkedLibrary.CVR_Read_FPContent())
  else console.log('CVR_Read_FPContent', linkedLibrary.CVR_Read_FPContent(7))

  const contentLengthBuffer = ref.alloc('int')
  const contentCharArray = new CharArray(BMP_DATA_BYTE_LENGTH)
  const contentUCharArray = new UCharArray(BMP_DATA_BYTE_LENGTH)

  console.log('GetPeopleName', linkedLibrary.GetPeopleName(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleName', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleName===', readCStringByGB2312(contentCharArray))
  console.log('reinterpretByGB2312', reinterpretByGB2312(contentCharArray, contentLengthBuffer.deref() - 1))

  console.log('GetPeopleSex', linkedLibrary.GetPeopleSex(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleSex', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleSex===', readCStringByGB2312(contentCharArray))
  console.log('reinterpretByGB2312', reinterpretByGB2312(contentCharArray, contentLengthBuffer.deref() - 1))

  console.log('GetPeopleNation', linkedLibrary.GetPeopleNation(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleNation', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleNation===', readCStringByGB2312(contentCharArray))
  console.log('reinterpretByGB2312', reinterpretByGB2312(contentCharArray, contentLengthBuffer.deref() - 1))

  console.log('GetPeopleBirthday', linkedLibrary.GetPeopleBirthday(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleBirthday', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleBirthday===', readCString(contentCharArray), ref.readCString(contentCharArray.buffer))

  console.log('GetPeopleIDCode', linkedLibrary.GetPeopleIDCode(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleIDCode', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetPeopleIDCode===', readCString(contentCharArray), ref.readCString(contentCharArray.buffer))

  console.log('GetDepartment', linkedLibrary.GetDepartment(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetDepartment', contentLengthBuffer.deref(), contentCharArray)
  console.log('GetDepartment===', readCStringByGB2312(contentCharArray))
  console.log('reinterpretByGB2312', reinterpretByGB2312(contentCharArray, contentLengthBuffer.deref() - 1))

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
  console.log('GetCertType===', readCStringByGB2312(contentUCharArray))
  console.log('reinterpretByGB2312', reinterpretByGB2312(contentUCharArray, contentLengthBuffer.deref() - 1))

  console.log('GetPassCheckID', linkedLibrary.GetPassCheckID(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetPassCheckID', contentLengthBuffer.deref(), contentUCharArray)
  console.log('GetPassCheckID===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))

  console.log('GetPeopleAddress', linkedLibrary.GetPeopleAddress(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleAddress', contentLengthBuffer.deref(), contentUCharArray)
  console.log('GetPeopleAddress===', readCStringByGB2312(contentUCharArray))
  console.log('reinterpretByGB2312', reinterpretByGB2312(contentUCharArray, contentLengthBuffer.deref() - 1))

  console.log('GetIssuesNum', linkedLibrary.GetIssuesNum(contentLengthBuffer))
  console.log('===GetIssuesNum', contentLengthBuffer.deref())

  // TODO GetBMPData
  console.log('GetBMPData', linkedLibrary.GetBMPData(contentUCharArray.buffer, contentLengthBuffer))
  console.log('===GetBMPData', contentLengthBuffer.deref(), contentUCharArray)

  if (IS_WINDOWS) {
    console.log('GetPeopleChineseName', linkedLibrary.GetPeopleChineseName(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleChineseName', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetPeopleChineseName===', readCStringByGB2312(contentUCharArray))
    console.log('reinterpretByGB2312', reinterpretByGB2312(contentUCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetPeopleCertVersion', linkedLibrary.GetPeopleCertVersion(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleCertVersion', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetPeopleCertVersion===', readCStringByGB2312(contentUCharArray))
    console.log('reinterpretByGB2312', reinterpretByGB2312(contentUCharArray, contentLengthBuffer.deref() - 1))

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
    console.log('GetStandbyEName===', readCStringByGB2312(contentUCharArray))
    console.log('reinterpretByGB2312', reinterpretByGB2312(contentUCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetOldForeignerIDCode', linkedLibrary.GetOldForeignerIDCode(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetOldForeignerIDCode', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetOldForeignerIDCode===', readCStringByGB2312(contentUCharArray))
    console.log('reinterpretByGB2312', reinterpretByGB2312(contentUCharArray, contentLengthBuffer.deref() - 1))

    // GetJpgData: ['int', ['uchar *', 'int *']], // 获取jpg二进制数据
    // Getbase64JpgData: ['int', ['uchar *', 'int *']], // U 得到头像照片 jpg 的 base64 编码，不超过 38862*2 字节
    // Getbase64BMPData: ['int', ['uchar *', 'int *']], // U 得到头像照片 base64 编码，不超过 38862*4 字节
    // console.log('GetBMPData', linkedLibrary.GetBMPData(contentUCharArray.buffer, contentLengthBuffer))
    // console.log('===GetBMPData', contentLengthBuffer.deref(), contentUCharArray)

  } else {
    console.log('GetPeopleChineseName', linkedLibrary.GetPeopleChineseName(contentCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleChineseName', contentLengthBuffer.deref(), contentCharArray)
    console.log('GetPeopleChineseName===', readCStringByGB2312(contentCharArray))
    console.log('reinterpretByGB2312', reinterpretByGB2312(contentCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetPeopleCertVersion', linkedLibrary.GetPeopleCertVersion(contentCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleCertVersion', contentLengthBuffer.deref(), contentCharArray)
    console.log('GetPeopleCertVersion===', readCStringByGB2312(contentCharArray))
    console.log('reinterpretByGB2312', reinterpretByGB2312(contentCharArray, contentLengthBuffer.deref() - 1))

    console.log('GetPeopleOldIDCardNumber', linkedLibrary.GetPeopleOldIDCardNumber(contentUCharArray.buffer, contentLengthBuffer))
    console.log('===GetPeopleOldIDCardNumber', contentLengthBuffer.deref(), contentUCharArray)
    console.log('GetPeopleOldIDCardNumber===', readCString(contentUCharArray), ref.readCString(contentUCharArray.buffer))
  }

  console.log('CVR_Read_Content===========================end')
}

function close() {
  console.log('CVR_CloseComm', linkedLibrary.CVR_CloseComm())
  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())
}

function checkLicense() {
  if (!IS_WINDOWS) return true

  const licensePathUCharArray = new UCharArray(MAXIMUM_PATH_LENGTH)
  const licensePathLengthBuffer = ref.alloc('int')

  console.log('GetLicensePath', linkedLibrary.GetLicensePath(licensePathUCharArray.buffer, licensePathLengthBuffer))

  const licensePath = readCStringByGB2312(licensePathUCharArray)

  console.log('licensePathUCharArray===========================start')
  console.log('licensePathLengthBuffer', licensePathLengthBuffer.deref())
  console.log('reinterpretByGB2312', reinterpretByGB2312(licensePathUCharArray, licensePathLengthBuffer.deref() - 1))
  console.log('readCStringByGB2312', licensePath)
  console.log('readCString', readCString(licensePathUCharArray, licensePathLengthBuffer.deref()))
  console.log('licensePathUCharArray===========================end')

  if (!licensePath) return false

  return copyLicenseFile(__dirname, 'license.dat', licensePath)
}

exports = module.exports = open

exports.open = open
exports.read = read
exports.close = close

exports.moduleService = moduleService

moduleService.open = open
moduleService.read = read
moduleService.close = close
