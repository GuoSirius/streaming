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
