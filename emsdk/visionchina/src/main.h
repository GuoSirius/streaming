#ifndef __MAIN_H__
#define __MAIN_H__

typedef int (*p_CVR_GetSAMID)(char *SAMID, int *length);
typedef int (*p_CVR_GetStatus)();
typedef int (*p_CVR_FindCard)();
typedef int (*p_CVR_SelectCard)();

typedef int (*p_CVR_InitComm)(const char *path, int protocolType);
typedef int (*p_CVR_CloseComm)();   
typedef int (*p_CVR_Authenticate)();
typedef int (*p_CVR_AuthenticateForNoJudge)();
typedef int (*p_CVR_Read_Content)(int active);
typedef int (*p_CVR_Read_FPContent)(int active);

typedef int (*p_GetPeopleName)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleSex)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleNation)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleBirthday)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleIDCode)(char *strTmp, int *strLen);
typedef int (*p_GetDepartment)(char *strTmp, int *strLen);
typedef int (*p_GetStartDate)(char *strTmp, int *strLen);
typedef int (*p_GetEndDate)(char *strTmp, int *strLen);

typedef int (*p_GetSexCode)(unsigned char *sexData, int *pLen);
typedef int (*p_GetNationCode)(unsigned char *nationData, int *strLen);

typedef int (*p_GetFPDate)(unsigned char *pData, int *pLen);
typedef int (*p_GetCertType)(unsigned char *nationData, int *pLen);
typedef int (*p_GetJpgData)(unsigned char *jpgData, int *pLen);
typedef int (*p_Getbase64JpgData)(unsigned char *pData, int *pLen);
typedef int (*p_GetBMPData)(unsigned char *pData, int *pLen);
typedef int (*p_Getbase64BMPData)(unsigned char *pData, int *pLen);

typedef int (*p_GetPassCheckID)(unsigned char *strTmp, int *strLen);
typedef int (*p_GetIssuesNum)(unsigned char *strTmp, int *strLen);
// typedef int (*p_GetIssuesNum)(int *IssuesNum);

typedef int (*p_GetPeopleAddress)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleChineseName)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleCertVersion)(char *strTmp, int *strLen);
typedef int (*p_GetPeopleOldIDCardNumber)(char *strTmp, int *strLen);

typedef int (*p_CVR_GetUID)(char *UID, int *length);
typedef int (*p_GetOldForeignerIDCode)(unsigned char *strTmp, int *strLen);

typedef int (*p_CVR_Get125KCardID)(unsigned char *FisCardID, int *FisCardIDLen);

void* handle_100ud = NULL;

p_CVR_GetSAMID CVR_GetSAMID = NULL;
p_CVR_GetStatus CVR_GetStatus = NULL;
p_CVR_FindCard CVR_FindCard = NULL;
p_CVR_SelectCard CVR_SelectCard = NULL;

p_CVR_InitComm CVR_InitComm = NULL;
p_CVR_CloseComm CVR_CloseComm = NULL;
p_CVR_Authenticate CVR_Authenticate = NULL;
p_CVR_AuthenticateForNoJudge CVR_AuthenticateForNoJudge = NULL;
p_CVR_Read_Content CVR_Read_Content = NULL;
p_CVR_Read_FPContent CVR_Read_FPContent = NULL;

p_GetPeopleName GetPeopleName = NULL;
p_GetPeopleSex GetPeopleSex = NULL;
p_GetPeopleNation GetPeopleNation = NULL;
p_GetPeopleBirthday GetPeopleBirthday = NULL;
p_GetPeopleIDCode GetPeopleIDCode = NULL;
p_GetDepartment GetDepartment = NULL;
p_GetStartDate GetStartDate = NULL;
p_GetEndDate GetEndDate = NULL;

p_GetSexCode GetSexCode = NULL;
p_GetNationCode GetNationCode = NULL;

p_GetFPDate GetFPDate = NULL;
p_GetCertType GetCertType = NULL;
p_GetJpgData GetJpgData = NULL;
p_Getbase64JpgData Getbase64JpgData = NULL;
p_GetBMPData GetBMPData = NULL;
p_Getbase64BMPData Getbase64BMPData = NULL;

p_GetPassCheckID GetPassCheckID = NULL;
p_GetIssuesNum GetIssuesNum = NULL;

p_GetPeopleAddress GetPeopleAddress = NULL;
p_GetPeopleChineseName GetPeopleChineseName = NULL;
p_GetPeopleCertVersion GetPeopleCertVersion = NULL;
p_GetPeopleOldIDCardNumber GetPeopleOldIDCardNumber = NULL;

p_CVR_GetUID CVR_GetUID = NULL;
p_GetOldForeignerIDCode GetOldForeignerIDCode = NULL;

p_CVR_Get125KCardID CVR_Get125KCardID = NULL;

#endif
