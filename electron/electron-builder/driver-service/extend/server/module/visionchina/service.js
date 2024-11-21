// https://zhuanlan.zhihu.com/p/40526242
// https://www.cnblogs.com/onesea/p/15879830.html
// https://www.cnblogs.com/onesea/p/15875092.html
// https://segmentfault.com/a/1190000039355462?sort=votes
const ref = require('ref-napi')
const ArrayType = require('ref-array-di')(ref)

const { linkedLibrary, loadLinkLibrary } = require('./linked-library')

const { PROTOCOL_TYPE } = require('./constant')

const CharArray = ArrayType('char')

const moduleService = {}

function open(responseAck, params, data, isBinary) {
  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  console.log('CVR_InitComm', linkedLibrary.CVR_InitComm(1001))
  // console.log('CVR_InitComm', linkedLibrary.CVR_InitComm(ref.types.NULL, PROTOCOL_TYPE.USB_OTG))

  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  // 05-03-20200724-0010495759-4123382953
  // const samIDBuffer = ref.alloc('char *')
  // const samIDBuffer = ref.alloc('CString')
  const samIDBuffer = ref.allocCString('')

  console.log('CVR_GetSAMID', linkedLibrary.CVR_GetSAMID(samIDBuffer))

  const a = ref.alloc('int', 1000)
  const b = ref.ref(a)
  const c = a.ref()
  const d = ref.alloc('int *')
  const e = ref.alloc('int *', a)

  console.log('a=======', a)
  console.log('a=======', a.hexAddress())
  console.log('b=======', b)
  console.log('c=======', c)
  console.log('d=======', d)
  console.log('d=======', ref.set(d, 0, a), d)
  console.log('d=======', ref.writePointer(d, 0, a), d)
  console.log('e=======', e)

  console.log('NULL_POINTER', ref.getType(ref.NULL_POINTER))

  console.log('samIDBuffer===========================')
  console.log(samIDBuffer)
  console.log(samIDBuffer.length, samIDBuffer.toString())
  console.log(ref.readCString(samIDBuffer))
  console.log(ref.getType(samIDBuffer))
  ref.set(samIDBuffer, 0, ref.NULL)
  console.log('samIDBuffer===========================')

  // const licensePathBuffer = ref.alloc('uchar *')
  // const licensePathBuffer = ref.alloc('CString')
  const licensePathBuffer = ref.allocCString('')

  const licensePathLengthBuffer = ref.alloc('int')
  const _licensePathLengthBuffer = licensePathLengthBuffer.ref()
  // const _licensePathLengthBuffer = ref.alloc('int *', licensePathLengthBuffer)

  console.log('licensePathLengthBuffer===hexAddress', licensePathLengthBuffer.hexAddress())
  console.log('_licensePathLengthBuffer', _licensePathLengthBuffer.deref())

  console.log('GetLicensePath', linkedLibrary.GetLicensePath(licensePathBuffer, _licensePathLengthBuffer.deref()))

  console.log('licensePathBuffer===========================')
  console.log(licensePathBuffer)
  console.log(licensePathBuffer.length, licensePathBuffer.toString())
  console.log(ref.readCString(licensePathBuffer))
  console.log(ref.getType(licensePathBuffer))
  console.log(Buffer.from(licensePathBuffer).toString())
  console.log('licensePathBuffer===========================')

  console.log('licensePathLengthBuffer===========================')
  console.log(licensePathLengthBuffer)
  console.log(licensePathLengthBuffer.toString())
  console.log(ref.getType(licensePathLengthBuffer))

  console.log('deref===', licensePathLengthBuffer.deref())
  console.log('deref===', ref.deref(licensePathLengthBuffer))
  // console.log('deref===', ref.deref(ref.deref(licensePathLengthBuffer)))

  const length = ref.get(licensePathLengthBuffer)

  console.log(length)
  // console.log(ref.readPointer(licensePathBuffer, 0, length))
  // console.log(ref.readPointer(ref.deref(licensePathBuffer), 0, length))
  console.log('licensePathLengthBuffer===========================')

  ref.set(licensePathBuffer, 0, ref.NULL)
  ref.set(licensePathLengthBuffer, 0, ref.NULL)

  console.log('CVR_CloseComm', linkedLibrary.CVR_CloseComm())
  console.log('CVR_GetStatus', linkedLibrary.CVR_GetStatus())

  responseAck.json(linkedLibrary)
}

function read() {
  // body...
}

function close() {
  // body...
}

exports = module.exports = open

exports.open = open
exports.read = read
exports.close = close

exports.moduleService = moduleService

moduleService.open = open
moduleService.read = read
moduleService.close = close
