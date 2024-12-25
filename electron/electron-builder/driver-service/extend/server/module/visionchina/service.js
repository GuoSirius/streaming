// https://zhuanlan.zhihu.com/p/40526242
// https://www.cnblogs.com/onesea/p/15879830.html
// https://www.cnblogs.com/onesea/p/15875092.html
// https://segmentfault.com/a/1190000039355462?sort=votes
const ref = require('ref-napi')
const ArrayType = require('ref-array-di')(ref)

const iconv = require('iconv-lite')

const { linkedLibrary, loadLinkLibrary } = require('./linked-library')

const { PROTOCOL_TYPE } = require('./constant')

const CharArray = ArrayType('char')
const UCharArray = ArrayType('uchar')

const moduleService = {}

let isBusy = false

function open(responseAck, params, data, isBinary) {
  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  console.log('CVR_InitComm', linkedLibrary.CVR_InitComm(1001))
  // console.log('CVR_InitComm', linkedLibrary.CVR_InitComm(ref.types.NULL, PROTOCOL_TYPE.USB_OTG))

  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  // 05-03-20200724-0010495759-4123382953
  const samIDCharArray = new CharArray(50)

  console.log('CVR_GetSAMID', linkedLibrary.CVR_GetSAMID(samIDCharArray.buffer))

  console.log('CVR_Authenticate', linkedLibrary.CVR_Authenticate())
  console.log('CVR_AuthenticateForNoJudge', linkedLibrary.CVR_AuthenticateForNoJudge())

  read()

  console.log('samIDCharArray===========================start')
  console.log(samIDCharArray)
  console.log(samIDCharArray.length, samIDCharArray.toString())
  console.log(Buffer.from(samIDCharArray).toString(), Buffer.from(samIDCharArray).toString().length)
  console.log(samIDCharArray.ref().deref())
  console.log(ref.getType(samIDCharArray))
  console.log('samIDCharArray===========================end')

  checkLicense()

  console.log('CVR_CloseComm', linkedLibrary.CVR_CloseComm())
  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  responseAck.json(linkedLibrary)
}

function read() {
  console.log('CVR_Read_Content===========================start')
  console.log('CVR_Read_Content', linkedLibrary.CVR_Read_Content(1))
  // console.log('CVR_Read_FPContent', linkedLibrary.CVR_Read_FPContent())

  const contentLengthBuffer = ref.alloc('int')
  const contentCharArray = new CharArray(255)

  console.log('GetPeopleIDCode', linkedLibrary.GetPeopleIDCode(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleIDCode', contentLengthBuffer.deref(), contentCharArray.toString())
  console.log('GetPeopleIDCode===', Buffer.from(contentCharArray).toString(), ref.readCString(contentCharArray.buffer))

  console.log('GetPeopleName', linkedLibrary.GetPeopleName(contentCharArray.buffer, contentLengthBuffer))
  console.log('===GetPeopleName', contentLengthBuffer.deref(), contentCharArray.toString())
  console.log('GetPeopleName===', iconv.decode(Buffer.from(contentCharArray), 'GB2312'))
  console.log('reinterpret', iconv.decode(ref.reinterpret(contentCharArray.buffer, contentLengthBuffer.deref()), 'GB2312'))
  console.log('reinterpretUntilZeros', iconv.decode(ref.reinterpretUntilZeros(contentCharArray.buffer, 1), 'GB2312'))

  console.log('CVR_Read_Content===========================end')
}

function close() {
  console.log('CVR_CloseComm', linkedLibrary.CVR_CloseComm())
}

function checkLicense() {
  // const licensePathBuffer = ref.alloc('uchar *')
  // const licensePathBuffer = ref.alloc('CString')
  const licensePathBuffer = ref.allocCString('')

  const licensePathLengthBuffer = ref.alloc('int')
  const licensePathLengthPointer = licensePathLengthBuffer.ref()
  // const licensePathLengthPointer = ref.alloc('int *', licensePathLengthBuffer)

  console.log('licensePathLengthBuffer===hexAddress', licensePathLengthBuffer.hexAddress())
  console.log('licensePathLengthPointer', licensePathLengthPointer.deref())

  console.log('GetLicensePath', linkedLibrary.GetLicensePath(licensePathBuffer, licensePathLengthPointer.deref()))

  console.log('licensePathBuffer===========================start')
  console.log(licensePathBuffer)
  console.log(licensePathBuffer.length, licensePathBuffer.toString())
  console.log(ref.readCString(licensePathBuffer))
  console.log(ref.getType(licensePathBuffer))
  console.log(Buffer.from(licensePathBuffer).toString())
  console.log('licensePathBuffer===========================end')

  console.log('licensePathLengthBuffer===========================start')
  console.log(licensePathLengthBuffer)
  console.log(licensePathLengthBuffer.toString())
  console.log(ref.getType(licensePathLengthBuffer))

  console.log('deref===', licensePathLengthBuffer.deref())
  console.log('deref===', ref.deref(licensePathLengthBuffer))
  console.log('deref===', ref.deref(ref.deref(licensePathLengthPointer)))

  const length = ref.get(licensePathLengthBuffer)

  console.log('length===', length)
  console.log('licensePathLengthBuffer===========================end')
}

exports = module.exports = open

exports.open = open
exports.read = read
exports.close = close

exports.moduleService = moduleService

moduleService.open = open
moduleService.read = read
moduleService.close = close
