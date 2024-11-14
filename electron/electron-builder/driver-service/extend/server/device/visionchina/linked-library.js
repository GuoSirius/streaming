// https://tootallnate.github.io/ref/
// https://github.com/node-ffi/node-ffi/wiki/Node-FFI-Tutorial
const ref = require('ref-napi')
const ffi = require('ffi-napi')

const { getLinkLibrary } = require('../helper')

const library = {}

ffi.Library(getLinkLibrary(__dirname, 'Termb.dll'), {
  CVR_GetStatus: ['int', []],
  CVR_FindCard: ['int', []],
  CVR_SelectCard: ['int', []],

  CVR_InitComm: ['int', ['int']],
  CVR_CloseComm: ['int', []],
  CVR_Authenticate: ['int', []],
  CVR_AuthenticateForNoJudge: ['int', []],
  CVR_Read_Content: ['int', ['int']],
  CVR_Read_FPContent: ['int', ['int']],

  GetPeopleName: ['int', ['pointer', 'pointer']],
  GetPeopleSex: ['int', ['pointer', 'pointer']],
  GetPeopleNation: ['int', ['pointer', 'pointer']],
  GetPeopleBirthday: ['int', ['pointer', 'pointer']],
  GetPeopleIDCode: ['int', ['pointer', 'pointer']],
  GetDepartment: ['int', ['pointer', 'pointer']],
  GetStartDate: ['int', ['pointer', 'pointer']],
  GetEndDate: ['int', ['pointer', 'pointer']],
  CVR_GetSAMID: ['int', ['pointer', 'pointer']],

  GetSexCode: ['int', ['pointer', 'pointer']],
  GetNationCode: ['int', ['pointer', 'pointer']],

  GetFPDate: ['int', ['pointer', 'pointer']],
  GetCertType: ['int', ['pointer', 'pointer']],
  GetJpgData: ['int', ['pointer', 'pointer']],
  Getbase64JpgData: ['int', ['pointer', 'pointer']],
  GetBMPData: ['int', ['pointer', 'pointer']],
  Getbase64BMPData: ['int', ['pointer', 'pointer']],

  GetPassCheckID: ['int', ['pointer', 'pointer']],
  GetIssuesNum: ['int', ['pointer', 'pointer']],

  GetPeopleAddress: ['int', ['pointer', 'pointer']],
  GetPeopleChineseName: ['int', ['pointer', 'pointer']],
  GetPeopleCertVersion: ['int', ['pointer', 'pointer']],
  // GetPeopleOldIDCardNumber: ['int', ['pointer', 'pointer']],
  GetOldIDCardNumber: ['int', ['pointer', 'pointer']],
  GetStandbyEName: ['int', ['pointer', 'pointer']],

  // CVR_GetUID: ['int', ['pointer', 'pointer']],
  CVR_Read_SDT: ['int', ['pointer', 'pointer', 'pointer', 'pointer', 'pointer']],
  GetNewAppMsg: ['int', ['pointer', 'pointer']],
  GetLicensePath: ['int', ['pointer', 'pointer']],
  GetLicensePathU: ['int', ['pointer', 'pointer']],
  GetOldForeignerIDCode: ['int', ['pointer', 'pointer']],

  // CVR_Get125KCardID: ['int', ['pointer', 'pointer']],
}, library)

console.log(ffi)
console.log(library)

let result = 0

result = library.CVR_GetStatus()
console.log('CVR_GetStatus===', result)

result = library.CVR_InitComm(1001)
console.log('CVR_InitComm===', result)

result = library.CVR_Authenticate()
console.log('CVR_Authenticate===', result)

result = library.CVR_Read_Content(1)
console.log('CVR_Read_Content===', result)

result = library.CVR_CloseComm()
console.log('CVR_CloseComm===', result)

exports = module.exports = library
