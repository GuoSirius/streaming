// const ffi = require('ffi-napi')
const ffi = require('../ffi')

const { IS_MAC, IS_LINUX, IS_WINDOWS, arch, platform, platformArch } = require('../../platform-architecture')

const { getLinkLibraryFilename, mergeLinkLibraryMethod } = require('../helper')

const { LINK_LIBRARY_DIRNAME } = require('./constant')

const commonLinkLibraryMethodMap = {
  CVR_InitComm: ['int', ['int']], // 初始化连接
  CVR_CloseComm: ['int', []], // 关闭连接

  CVR_GetStatus: ['int', []], // 获取设备状态
  CVR_GetSAMID: ['int', ['char *']], // U 得到安全模块号
  CVR_FindCard: ['int', []], // 找卡
  CVR_SelectCard: ['int', []], // 选卡

  CVR_Authenticate: ['int', []], // 卡认证
  CVR_AuthenticateForNoJudge: ['int', []], // 卡认证一直成功版本
  CVR_Read_Content: ['int', ['int']], // 读卡操作
  CVR_Read_FPContent: ['int', []], // 读卡操作，含指纹

  GetPeopleName: ['int', ['char *', 'int *']], // U 得到姓名信息
  GetPeopleSex: ['int', ['char *', 'int *']], // U 得到性别信息
  GetPeopleNation: ['int', ['char *', 'int *']], // U 得到民族信息
  GetPeopleBirthday: ['int', ['char *', 'int *']], // U 得到出生日期
  GetPeopleIDCode: ['int', ['char *', 'int *']], // U 得到身份证号信息
  GetDepartment: ['int', ['char *', 'int *']], // U 得到发证机关信息
  GetStartDate: ['int', ['char *', 'int *']], // U 得到有效开始日期
  GetEndDate: ['int', ['char *', 'int *']], // U 得到有效截止日期

  GetFPDate: ['int', ['uchar *', 'int *']], // U 得到指纹数据，不超过 1024 字节
  GetCertType: ['int', ['uchar *', 'int *']], // U 获取证件类别
  GetPassCheckID: ['int', ['uchar *', 'int *']], // U 通行证号码，18 字节
  GetPeopleAddress: ['int', ['char *', 'int *']], // U 得到地址信息

  GetIssuesNum: ['int', ['int *']], // U 签发次数，4 字节

  GetBMPData: ['int', ['uchar *', 'int *']], // 得到头像照片bmp数据，不超过 38862 字节

  GetPeopleChineseName: ['int', ['uchar *', 'int *']], // U 得到外国人中文姓名
  GetPeopleCertVersion: ['int', ['uchar *', 'int *']], // U 得到外国人证件版本
}

const linkedLibrary = loadLinkLibrary()

function loadLinkLibrary() {
  const linkedLibraryMethodMap = {}

  exports.linkedLibraryMethodMap = linkedLibraryMethodMap

  let linkLibraryFilename = ''
  let linkLibraryMethodMap = {}

  if (IS_WINDOWS) {
    linkLibraryFilename = getLinkLibraryFilename(LINK_LIBRARY_DIRNAME, 'Termb.dll')

    linkLibraryMethodMap = mergeLinkLibraryMethod({}, commonLinkLibraryMethodMap, {
      CVR_Read_SDT: ['int', ['char *', 'uchar *', 'int *', 'uchar *', 'int *']], // 获取证件原始数据输出

      // 身份证读取成功，但无法解析出照片时，使用此函数获取当前路径，并将license.dat文件拷贝到获取的路径下即可
      GetLicensePath: ['int', ['uchar *', 'int *']],
      GetLicensePathU: ['int', ['uchar *', 'int *']],

      GetSexCode: ['int', ['uchar *', 'int *']], // U 得到性别代码
      GetNationCode: ['int', ['uchar *', 'int *']], // U 得到居民民族代码

      GetNewAppMsg: ['int', ['uchar *', 'int *']], // U 获取追加地址

      GetJpgData: ['int', ['uchar *', 'int *']], // 获取jpg二进制数据
      Getbase64JpgData: ['int', ['uchar *', 'int *']], // U 得到头像照片 jpg 的 base64 编码，不超过 38862*2 字节
      Getbase64BMPData: ['int', ['uchar *', 'int *']], // U 得到头像照片 base64 编码，不超过 38862*4 字节

      GetOldIDCardNumber: ['int', ['uchar *', 'int *']], // U 获取旧版外国人证件号码
      GetStandbyEName: ['int', ['uchar *', 'int *']], // U 获取英文备用名
      GetOldForeignerIDCode: ['int', ['uchar *', 'int *']], // U 获取旧版外国人号码
    })
  } else if (IS_LINUX) {
    linkLibraryFilename = getLinkLibraryFilename(LINK_LIBRARY_DIRNAME, 'lib100UD.so')

    linkLibraryMethodMap = mergeLinkLibraryMethod({}, commonLinkLibraryMethodMap, {
      // 重载版本 start
      CVR_InitComm: ['int', ['char *', 'int']], // 初始化连接，设备对应的路径，如果是串口协议必须指定，USB此处可填 NULL

      CVR_GetSAMID: ['int', ['char *', 'int *']], // 得到安全模块号

      CVR_Read_FPContent: ['int', ['int']], // 读卡操作，含指纹

      GetIssuesNum: ['int', ['char *', 'int *']], // 签发次数，4 字节

      GetPeopleChineseName: ['int', ['char *', 'int *']], // 得到外国人中文姓名
      GetPeopleCertVersion: ['int', ['char *', 'int *']], // 得到外国人证件版本
      // 重载版本 end

      // CVR_LogSwitch: ['void', ['bool']], // 日志开关（带日志版特有函数）
      CVR_GetUID: ['int', ['char *', 'int *']],

      CVR_AnalysisCardInfo: ['int', ['uchar *', 'int']], // 解析读卡二进制数据

      CVR_MF_HL_Request: ['int', ['uchar', 'uint *', 'ushort *']], // M1卡卡认证
      CVR_MF_HL_Write: ['int', ['uchar', 'uint', 'uchar', 'uchar', 'uchar *', 'uint']], // M1卡写卡
      CVR_MF_HL_Read: ['int', ['uchar', 'uint', 'uchar', 'uchar', 'uchar *', 'uint']], // M1卡读卡

      CVR_M1_MF_GetFisCardID: ['int', ['char *', 'int *', 'char *', 'int *']], // 读金融卡

      GetPeopleOldIDCardNumber: ['int', ['uchar *', 'int *']],
    })
  } else if (IS_MAC) {
    // TODO
  }

  if (!linkLibraryFilename) return linkedLibraryMethodMap

  ffi.Library(linkLibraryFilename, linkLibraryMethodMap, linkedLibraryMethodMap, true)

  return linkedLibraryMethodMap
}

exports = module.exports = loadLinkLibrary

exports.loadLinkLibrary = loadLinkLibrary

exports.linkedLibrary = linkedLibrary
