// 预处理阶段会处理源码中的 #include、#ifdef、#define 等等编译器指令
// emcc -E -o main.i main.c

// 编译阶段会把预处理得到的代码转换成文本格式的汇编代码（.s）。
// emcc -S -o main.s main.i

// 汇编阶段会由上一步得到的汇编代码生成二进制格式的目标文件（.o）
// emcc -c -o main.o main.s

// emcc -lembind -O0 -g3 main.c -o dist/visionchina.html -sEXPORTED_RUNTIME_METHODS=ccall,cwrap --preload-file ./lib -sLINKABLE=1 -sDYNCALLS=1 -sDYLINK_DEBUG=1 -sEXPORT_ALL=1 -sMAIN_MODULE=1 -sWASM=1

// emcc -lembind -O0 -g3 src/main.c -o dist/visionchina.html -sEXPORTED_RUNTIME_METHODS=ccall,cwrap --preload-file ./src/lib -sLINKABLE=1 -sDYNCALLS=1 -sDYLINK_DEBUG=1 -sEXPORT_ALL=1 -sMAIN_MODULE=1 -sWASM=1

// emcc -lembind -O3 -g0 src/main.c -o dist/visionchina.js -sEXPORTED_RUNTIME_METHODS=ccall,cwrap -sMODULARIZE -sEXPORT_NAME=visionchina -sEXPORTED_FUNCTIONS=[_main] --embed-file ./src/lib -sLINKABLE=1 -sDYNCALLS=1 -sEXPORT_ALL=1 -sMAIN_MODULE=1 -sWASM=1

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <sys/time.h>
#include <unistd.h>
#include <signal.h>
#include <dlfcn.h>

#include "main.h"

// 如果调用了 CVR_InitComm 成功打开设备，程序结束前一定要调用 CVR_CloseComm 函数，否则下次执行程序将会出错
void my_handler(int s) {
	usleep(100000);
	printf("Caught signal %d, call CVR_CloseComm()\n", s);

	int iRet = CVR_CloseComm();

	if (iRet != 1) {
		printf("CVR_CloseComm failed, Ret = %d\n", iRet);
	}

	// 延时 100ms 等待系统内部释放资源完成
	usleep(100000);
	exit(0); 
}

//接口测试
int main() {
  const char* const filename = "./lib/hello_world_file.txt";

  FILE *file = fopen(filename, "rb");
  if (!file) {
    printf("cannot open file\n");
    return 1;
  }
  while (!feof(file)) {
    char c = fgetc(file);

    if (c != EOF) putchar(c);
  }
  fclose(file);

  #if defined(_WIN16) || defined(_WIN32) || defined(_WIN64)
    // Windows系统
    handle_100ud = dlopen("./lib/dll/Termb.dll", RTLD_LAZY);
  #elif defined(__linux__)
    // Linux系统
    handle_100ud = dlopen("./lib/lib100UD.so", RTLD_LAZY);
  #elif defined(__APPLE__)
    // Mac OS系统
  #elif defined(__unix__)
    // 其他Unix/Posix系统
  #else
    // 其他系统
  #endif

  if (handle_100ud == NULL) handle_100ud = dlopen("./lib/lib100UD.so", RTLD_LAZY);

  if (handle_100ud == NULL) {
    printf("load 100ud.so failed, reason: %s\n", dlerror());

    return 0;
  }

  printf("load 100ud.so success\n");

  CVR_GetStatus = (p_CVR_GetStatus)dlsym(handle_100ud, "CVR_GetStatus");
  CVR_FindCard = (p_CVR_FindCard)dlsym(handle_100ud, "CVR_FindCard");
	CVR_SelectCard = (p_CVR_SelectCard)dlsym(handle_100ud, "CVR_SelectCard");

	CVR_InitComm = (p_CVR_InitComm)dlsym(handle_100ud, "CVR_InitComm");
  CVR_CloseComm = (p_CVR_CloseComm)dlsym(handle_100ud, "CVR_CloseComm");
	CVR_Authenticate = (p_CVR_Authenticate)dlsym(handle_100ud, "CVR_Authenticate");
	CVR_AuthenticateForNoJudge = (p_CVR_AuthenticateForNoJudge)dlsym(handle_100ud, "CVR_AuthenticateForNoJudge");
  CVR_Read_Content = (p_CVR_Read_Content)dlsym(handle_100ud, "CVR_Read_Content");
	CVR_Read_FPContent = (p_CVR_Read_FPContent)dlsym(handle_100ud, "CVR_Read_FPContent");

	GetPeopleName = (p_GetPeopleName)dlsym(handle_100ud, "GetPeopleName");
	GetPeopleSex = (p_GetPeopleSex)dlsym(handle_100ud, "GetPeopleSex");
	GetPeopleNation = (p_GetPeopleNation)dlsym(handle_100ud, "GetPeopleNation");
	GetPeopleBirthday = (p_GetPeopleBirthday)dlsym(handle_100ud, "GetPeopleBirthday");
	GetPeopleIDCode = (p_GetPeopleIDCode)dlsym(handle_100ud, "GetPeopleIDCode");
	GetDepartment = (p_GetDepartment)dlsym(handle_100ud, "GetDepartment");
	GetStartDate = (p_GetStartDate)dlsym(handle_100ud, "GetStartDate");
	GetEndDate = (p_GetEndDate)dlsym(handle_100ud, "GetEndDate");
  CVR_GetSAMID = (p_CVR_GetSAMID)dlsym(handle_100ud, "CVR_GetSAMID");

  GetSexCode = (p_GetSexCode)dlsym(handle_100ud, "GetSexCode");
  GetNationCode = (p_GetNationCode)dlsym(handle_100ud, "GetNationCode");

  GetFPDate = (p_GetFPDate)dlsym(handle_100ud, "GetFPDate");
  GetCertType = (p_GetCertType)dlsym(handle_100ud, "GetCertType");
  GetJpgData = (p_GetJpgData)dlsym(handle_100ud, "GetJpgData");
  Getbase64JpgData = (p_Getbase64JpgData)dlsym(handle_100ud, "Getbase64JpgData");
  GetBMPData = (p_GetBMPData)dlsym(handle_100ud, "GetBMPData");
	Getbase64BMPData = (p_Getbase64BMPData)dlsym(handle_100ud, "Getbase64BMPData");

  GetPassCheckID = (p_GetPassCheckID)dlsym(handle_100ud, "GetPassCheckID");
  GetIssuesNum = (p_GetIssuesNum)dlsym(handle_100ud, "GetIssuesNum");

	GetPeopleAddress = (p_GetPeopleAddress)dlsym(handle_100ud, "GetPeopleAddress");
  GetPeopleChineseName = (p_GetPeopleChineseName)dlsym(handle_100ud, "GetPeopleChineseName");
  GetPeopleCertVersion = (p_GetPeopleCertVersion)dlsym(handle_100ud, "GetPeopleCertVersion");
	GetPeopleOldIDCardNumber = (p_GetPeopleOldIDCardNumber)dlsym(handle_100ud, "GetPeopleOldIDCardNumber");

	CVR_GetUID = (p_CVR_GetUID)dlsym(handle_100ud, "CVR_GetUID");
	GetOldForeignerIDCode = (p_GetOldForeignerIDCode)dlsym(handle_100ud, "GetOldForeignerIDCode");

   if (!(CVR_GetSAMID && CVR_GetStatus && CVR_InitComm && CVR_CloseComm && CVR_AuthenticateForNoJudge
	 && CVR_Read_Content && GetPeopleName && GetPeopleSex && GetPeopleNation && GetPeopleBirthday && GetPeopleIDCode
	 && GetDepartment && GetStartDate && GetEndDate && GetPeopleAddress && GetBMPData && GetCertType && CVR_GetUID)) {
    printf("get func address failed\n");

    return 0;
  }

	struct sigaction sigIntHandler;

	sigIntHandler.sa_handler = my_handler;
	sigemptyset(&sigIntHandler.sa_mask);
	sigIntHandler.sa_flags = 0;
	sigaction(SIGINT, &sigIntHandler, NULL);
	
	// 初始化
	// const char *cPath = "/dev/ttyS1"; // 100D
	// const char *cPath = "/dev/ttyUSB0"; // 100A
	// const char *cPath = "/dev/ttyAMA1";

	// int iRet = CVR_InitComm(cPath, 1); // UART
	int iRet = CVR_InitComm(NULL, 2); // USB-OTG
	// int iRet = CVR_InitComm(NULL, 3); // USB-HID

	if (iRet != 1) {
		printf("CVR_InitComm failed, Ret = %d\n", iRet);
		return -1;
	}

  if (iRet != 100) return 0;
	
	usleep(1000000);
	
	// 读设备状态
	iRet = CVR_GetStatus();
	if (iRet != 1) {
		printf("CVR_GetStatus failed, Ret = %d\n", iRet);
		CVR_CloseComm();
		return -1;
	}

	printf("Device Status: OK\n");

	// 读安全模块号
	char strTemp[256] = { 0x00 };
	int strTempLen = sizeof(strTemp);
	iRet = CVR_GetSAMID(strTemp, &strTempLen);

	if (iRet != 1) printf("CVR_GetSAMID failed, Ret = %d\n", iRet);
	else printf("SAMID:%s\n", strTemp);
	
	bool bTerminate = false;
	struct timeval timeStart;
	struct timeval timeEnd; 

	int iCertType = 0;

	// 循环读卡
	while(!bTerminate) {
		usleep(300000);

		gettimeofday(&timeStart, NULL);
		
		// 卡认证
    // iRet = CVR_Authenticate();
		iRet = CVR_AuthenticateForNoJudge();

		if (iRet != 1) {
			printf("CVR_AuthenticateForNoJudge failed, Ret = %d\n", iRet);
			continue;
		}

		// 读卡
		iRet = CVR_Read_Content(1);

		if (iRet != 1) {
			printf("CVR_Read_Content failed, Ret = %d\n", iRet);
			continue;
		}

		gettimeofday(&timeEnd, NULL);

		int iTime = 1000 * (timeEnd.tv_sec - timeStart.tv_sec) + (timeEnd.tv_usec - timeStart.tv_usec) / 1000;

		printf("read card time : %d ms\n", iTime);

		// 获取卡类型
		strTempLen = sizeof(strTemp);
		memset(strTemp, 0, strTempLen);
		iRet = GetCertType((unsigned char*)strTemp, &strTempLen);

		if (iRet != 1) {
			printf("GetCertType failed, Ret = %d\n", iRet);
			continue;
		}

		printf("Card Type:%d\n", strTemp[0]);

		iCertType = strTemp[0];

		// 获取姓名
		strTempLen = sizeof(strTemp);
		memset(strTemp, 0, strTempLen);
		iRet = GetPeopleName(strTemp, &strTempLen);

		if (iRet != 1) {
			printf("GetPeopleName failed, Ret = %d\n", iRet);
			continue;
		}

		printf("People Name:%s\n", strTemp);

		// 获取性别
		strTempLen = sizeof(strTemp);
		memset(strTemp, 0, strTempLen);
		iRet = GetPeopleSex(strTemp, &strTempLen);

		if (iRet != 1) {
			printf("GetPeopleSex failed, Ret = %d\n", iRet);
			continue;
		}

		printf("People Sex:%s\n", strTemp);
		
		// 获取民族/国家地区
		strTempLen = sizeof(strTemp);
		memset(strTemp, 0, strTempLen);
		iRet = GetPeopleNation(strTemp, &strTempLen);

		if (iRet != 1) {
			printf("GetPeopleNation failed, Ret = %d\n", iRet);
			continue;
		}

		printf("People Nation:%s\n", strTemp);

		// // 获取 UID
		// strTempLen = sizeof(strTemp);
		// memset(strTemp, 0, strTempLen);
		// iRet = CVR_GetUID(strTemp, &strTempLen);

		// if (iRet != 1) {
		// 	printf("CVR_GetUID failed, Ret = %d\n", iRet);
		// 	continue;
		// }

		// printf("People GetUID:");

		// for (int i = 0; i < 8; i++) {
		// 	printf("%02X", (unsigned char)strTemp[i]);
		// }

		// printf("\n");

		if (iCertType == 4) {
			strTempLen = sizeof(strTemp);
			memset(strTemp, 0, strTempLen);
			iRet = GetPeopleBirthday(strTemp, &strTempLen);

			if (iRet != 1) {
				printf("GetPeopleBirthday failed, Ret = %d\n", iRet);
				continue;
			}

			printf("People Birthday:%s\n", strTemp);

			strTempLen = sizeof(strTemp);
			memset(strTemp, 0, strTempLen);
			iRet = GetPeopleIDCode(strTemp, &strTempLen);

			if (iRet != 1) {
				printf("GetPeopleIDCode failed, Ret = %d\n", iRet);
				continue;
			}

			printf("People IDCode:%s\n", strTemp);

			strTempLen = sizeof(strTemp);
			memset(strTemp, 0, strTempLen);
			iRet = GetPeopleChineseName(strTemp, &strTempLen);

			// 中文名有可能为空
			if (iRet != 1) {
				printf("GetPeopleChineseName failed, Ret = %d\n", iRet);
			} else {
				printf("People ChineseName:%s\n", strTemp);
			}

			strTempLen = sizeof(strTemp);
			memset(strTemp, 0, strTempLen);
			iRet = GetPeopleOldIDCardNumber(strTemp, &strTempLen);

			if (iRet != 1) {
				printf("GetPeopleOldIDCardNumber failed, Ret = %d\n", iRet);
				continue;
			}

			printf("People OldIDCardNumber:%s\n", strTemp);

			strTempLen = sizeof(strTemp);
			memset(strTemp, 0, strTempLen);
			iRet = GetIssuesNum((unsigned char*)strTemp, &strTempLen);

			if(iRet != 1) {
				printf("GetIssuesNum failed, Ret = %d\n", iRet);
				continue;
			}

			printf("People IssuesNum:%s\n", strTemp);

			strTempLen = sizeof(strTemp);
			memset(strTemp, 0, strTempLen);
			iRet = GetOldForeignerIDCode((unsigned char*)strTemp, &strTempLen);

			if(iRet != 1) {
				printf("GetOldForeignerIDCode failed, Ret = %d\n", iRet);
				continue;
			}

			printf("GetOldForeignerIDCode:%s\n", strTemp);
		}

		// 获取头像照片
		unsigned char arrPhotoData[38862];
		int iPhotoDataLen = sizeof(arrPhotoData);
		iRet = GetBMPData(arrPhotoData, &iPhotoDataLen);

		if (iRet != 1) {
			printf("GetBMPData failed, Ret = %d\n", iRet);
			continue;
		}
		
		FILE* fp_photo = fopen("./LibTestMainPhoto.bmp", "wb+");

		if (fp_photo == NULL) {
			printf(" write  Photo error\n");
			return -1;
		}

		fwrite(arrPhotoData, 1, iPhotoDataLen, fp_photo);
		fclose(fp_photo);
	}	

	iRet = CVR_CloseComm();

	if (iRet != 1) printf("CVR_CloseComm failed, Ret = %d\n", iRet);

	return 0;
}
