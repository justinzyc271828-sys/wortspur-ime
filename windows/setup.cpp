// Per-machine registration requires an owner click and Windows UAC. No default layout or trust changes.
#include "profile.hpp"
#include <shellapi.h>
#include <cstdio>
#include <stdexcept>
#include <vector>
using namespace wort;
using Str=std::wstring;
static Str error;
static void check(bool ok,const Str& action){
    if(!ok){error=action;throw std::runtime_error("setup");}
}
static void require(HRESULT hr,const Str& action){
    if(FAILED(hr)){
        wchar_t code[16];swprintf_s(code,L"0x%08lX",hr);
        check(false,action+L"  "+code);
    }
}
static Str location(REFKNOWNFOLDERID id){
    PWSTR base=nullptr;
    require(SHGetKnownFolderPath(id,0,nullptr,&base),L"Cannot resolve Program Files.");
    const Str parent(base);CoTaskMemFree(base);
    return parent+L"\\"+wort::installName;
}
static void checkPath(const Str& path,LPCWSTR variable,LPCWSTR machineValue){
    wchar_t expected[MAX_PATH]{};
    auto n=GetEnvironmentVariableW(variable,expected,MAX_PATH);
    wchar_t configured[MAX_PATH]{};DWORD bytes=sizeof configured;
    auto rc=RegGetValueW(HKEY_LOCAL_MACHINE,L"SOFTWARE\\Microsoft\\Windows\\CurrentVersion",
                         machineValue,RRF_RT_REG_SZ|RRF_SUBKEY_WOW6464KEY,nullptr,configured,&bytes);
    check(rc==ERROR_SUCCESS && n && n<MAX_PATH && !_wcsicmp(configured,expected) &&
          !_wcsicmp(path.c_str(),(Str(configured)+L"\\"+wort::installName).c_str()),
          L"安装目录校验失败，已停止。");
}
struct Payload {
    Str path;
    BYTE* bytes;
    DWORD size;
    Payload(const Str& file,int tag,WORD machine):path(file){
        auto res=FindResourceW(module,MAKEINTRESOURCEW(tag),RT_RCDATA);
        bytes=static_cast<BYTE*>(LockResource(LoadResource(module,res)));
        size=SizeofResource(module,res);
        check(bytes&&size>100,L"Missing embedded file.");
        if(machine){
            auto dos=reinterpret_cast<IMAGE_DOS_HEADER*>(bytes);
            check(dos->e_magic==IMAGE_DOS_SIGNATURE && dos->e_lfanew>0 && (DWORD)dos->e_lfanew+24<size,L"Invalid PE header.");
            auto nt=reinterpret_cast<IMAGE_NT_HEADERS*>(bytes+dos->e_lfanew);
            check(nt->Signature==IMAGE_NT_SIGNATURE && nt->FileHeader.Machine==machine,L"Architecture mismatch.");
        }
    }
    bool present()const{
        DWORD flags=GetFileAttributesW(path.c_str());
        if(flags==INVALID_FILE_ATTRIBUTES){
            auto err=GetLastError();return err!=ERROR_FILE_NOT_FOUND && err!=ERROR_PATH_NOT_FOUND;
        }
        return true;
    }
    bool identical()const{
        AutoHandle f(CreateFileW(path.c_str(),GENERIC_READ,FILE_SHARE_READ|FILE_SHARE_DELETE,nullptr,
                                 OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
        LARGE_INTEGER actual{};
        if(!f||!GetFileSizeEx(f.h,&actual)||actual.QuadPart!=size)return false;
        std::vector<BYTE> buf(size);
        DWORD read=0;
        return ReadFile(f.h,buf.data(),size,&read,nullptr)&&read==size&&memcmp(buf.data(),bytes,size)==0;
    }
    void extract(size_t& count){
        AutoHandle f(CreateFileW(path.c_str(),GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr));
        check(bool(f),L"Cannot create "+path);
        ++count;
        DWORD n=0;
        check(WriteFile(f.h,bytes,size,&n,nullptr)&&n==size,L"Cannot write "+path);
    }
};
struct ClassKey {
    const REGSAM view;
    const Str file;
    const Str base=L"SOFTWARE\\Classes\\CLSID\\"+guid(serviceId);
    struct Key {HKEY h=nullptr;~Key(){if(h)RegCloseKey(h);}};
    bool exists()const{
        Key k;
        return RegOpenKeyExW(HKEY_LOCAL_MACHINE,base.c_str(),0,KEY_READ|view,&k.h)!=ERROR_FILE_NOT_FOUND;
    }
    bool ours()const{
        Key k;
        if(RegOpenKeyExW(HKEY_LOCAL_MACHINE,(base+L"\\InprocServer32").c_str(),0,KEY_READ|view,&k.h)!=ERROR_SUCCESS)return false;
        wchar_t data[1024]{};
        DWORD bytes=sizeof data;
        return RegGetValueW(k.h,nullptr,nullptr,RRF_RT_REG_SZ,nullptr,data,&bytes)==ERROR_SUCCESS && file==data;
    }
    void create(bool& created)const{
        Key parent,k;
        DWORD kind=0;
        check(RegCreateKeyExW(HKEY_LOCAL_MACHINE,base.c_str(),0,nullptr,0,KEY_WRITE|view,nullptr,&parent.h,&kind)==ERROR_SUCCESS &&
               kind==REG_CREATED_NEW_KEY,L"Cannot reserve the Wortspur COM class.");
        created=true;
        check(RegCreateKeyExW(parent.h,L"InprocServer32",0,nullptr,0,KEY_WRITE|view,nullptr,&k.h,nullptr)==ERROR_SUCCESS,
              L"Cannot create the COM server entry.");
        auto set=[&](LPCWSTR name,const Str& text){
            check(RegSetValueExW(k.h,name,0,REG_SZ,reinterpret_cast<const BYTE*>(text.c_str()),
                              (DWORD)((text.size()+1)*sizeof(wchar_t)))==ERROR_SUCCESS,L"Cannot set the COM server path.");
        };
        set(nullptr,file);set(L"ThreadingModel",L"Apartment");
    }
    bool erase()const{
        LONG r=RegDeleteKeyExW(HKEY_LOCAL_MACHINE,(base+L"\\InprocServer32").c_str(),view,0);
        if(r!=ERROR_SUCCESS&&r!=ERROR_FILE_NOT_FOUND)return false;
        return RegDeleteKeyExW(HKEY_LOCAL_MACHINE,base.c_str(),view,0)==ERROR_SUCCESS;
    }
};
using Files=std::array<Payload,10>;
static Files payload(const Str& root,const Str& other){
    return {{
        {root+L"\\receipt.txt",205,0},
        {root+L"\\Wortspur.dll",201,IMAGE_FILE_MACHINE_AMD64},
        {other+L"\\Wortspur.dll",202,IMAGE_FILE_MACHINE_I386},
        {root+L"\\Wortspur.exe",203,IMAGE_FILE_MACHINE_AMD64},
        {root+L"\\Notices.txt",204,0},
        {root+L"\\NOTICE.md",206,0},
        {root+L"\\reference.tsv",207,0},
        {root+L"\\reader.wsg",208,0},
        {other+L"\\reader.wsg",208,0},
        {root+L"\\READINGS.md",209,0}
    }};
}
static void extractAll(Files& files,size_t& extracted){
    for(auto& f:files){f.extract(extracted);check(f.identical(),L"File verification failed.");}
}
static bool undoExtract(Files& files,size_t& extracted){
    while(extracted)if(!DeleteFileW(files[--extracted].path.c_str()))return false;
    return true;
}
static int run(const Str& command){
    const Str root=location(FOLDERID_ProgramFilesX64), other=location(FOLDERID_ProgramFilesX86);
    checkPath(root,L"ProgramFiles",L"ProgramFilesDir");
    checkPath(other,L"ProgramFiles(x86)",L"ProgramFilesDir (x86)");
    check(root!=other,L"Distinct x86 and x64 Program Files folders are required.");
    auto files=payload(root,other);
    ClassKey x64{KEY_WOW64_64KEY,files[1].path},x86{KEY_WOW64_32KEY,files[2].path};
    if(command==L"--verify-only")return 0;
    auto realDir=[](const Str& p){
        DWORD attrs=GetFileAttributesW(p.c_str());
        return attrs==INVALID_FILE_ATTRIBUTES || ((attrs&FILE_ATTRIBUTE_DIRECTORY)&&!(attrs&FILE_ATTRIBUTE_REPARSE_POINT));
    };
    check(realDir(root)&&realDir(other),L"Unexpected program path. No changes were made.");
    const bool remove=files[0].identical();
    TF_INPUTPROCESSORPROFILE info{};
    const auto status=state(info);
    require(status,L"Cannot establish the German input profile state.");
    const bool profile=status==S_OK;
    const bool freeSlot=!profile && !x64.exists() && !x86.exists() &&
        GetFileAttributesW(root.c_str())==INVALID_FILE_ATTRIBUTES && GetFileAttributesW(other.c_str())==INVALID_FILE_ATTRIBUTES;
    auto installed=[&]{return x64.ours() && x86.ours() &&
        std::all_of(files.begin(),files.end(),[](const Payload& f){return f.identical();});};
    if(command==L"--status"){
        if(freeSlot)return 10;
        if(!profile || !installed())return 13;
        return info.dwFlags&TF_IPP_FLAG_ENABLED?12:11;
    }
    const bool child=!command.empty();
    if(child)check(IsUserAnAdmin() && command==(remove?L"--remove-machine":L"--install-machine"),
                   L"安装状态已变化或未获管理员权限。没有执行操作。");
    if(!remove){
        check(freeSlot,L"已有安装记录或同名文件夹。请使用匹配的安装包，现有文件未被覆盖。");
    } else {
        for(auto& f:files)check(!f.present()||f.identical(),L"An installed file differs. Use the original installer.");
        check((!x64.exists()||x64.ours())&&(!x86.exists()||x86.ours()),L"Another installation owns the COM entries.");
        check(!(info.dwFlags&TF_IPP_FLAG_ENABLED),L"Switch to another input method and remove Wortspur for this user first, from Wortspur.exe or Language settings.");
    }
    if(!child){
        const bool admin=IsUserAnAdmin()!=FALSE;
        const Str msg=(remove?Str(L"从电脑移除 Wortspur 德语输入法和写作程序？\n本机词本将保留，证书信任不会被修改。请先关闭正在使用它的程序。"):
          Str(L"安装 Wortspur 0.4.1 德语输入法和写作程序？\n请先核对安装来源和签名。选中文字查词或检查语法。微信点「德语」输入。")+
          (admin?L"\n安装后用普通账户在写作程序中启用。":L"\n安装后添加到当前账户，默认输入法保持不变。"))+
          L"\n\n"+root+L"\n"+other+L"\n\n此操作将更新本机 TSF 和 COM 注册。";
        if(MessageBoxW(nullptr,msg.c_str(),title,MB_YESNO|MB_DEFBUTTON2|MB_ICONQUESTION)!=IDYES)return 2;
        if(!admin){
            // Only the owner can request the exact reviewed action. The elevated copy checks state again.
            wchar_t self[MAX_PATH]{};
            auto n=GetModuleFileNameW(nullptr,self,MAX_PATH);
            check(n && n<MAX_PATH,L"无法定位安装程序。");
            SHELLEXECUTEINFOW request{sizeof request};
            request.fMask=SEE_MASK_NOCLOSEPROCESS|SEE_MASK_NOASYNC|SEE_MASK_FLAG_NO_UI;
            request.lpVerb=L"runas";request.lpFile=self;request.nShow=SW_NORMAL;
            request.lpParameters=remove?L"--remove-machine":L"--install-machine";
            if(!ShellExecuteExW(&request)){
                if(GetLastError()==ERROR_CANCELLED)return 2;
                check(false,L"Windows 未启动安装程序。请检查签名和系统提示。");
            }
            AutoHandle process(request.hProcess);
            DWORD code=1;
            check(bool(process) && WaitForSingleObject(process.h,INFINITE)==WAIT_OBJECT_0 &&
                  GetExitCodeProcess(process.h,&code),L"安装结果未知。请先核对本机状态。");
            if(code)return code;
            if(remove){
                MessageBoxW(nullptr,L"已移除。个人词本和证书信任保持不变。",title,MB_OK);
                return 0;
            }
            check(installed(),L"安装内容不一致，未启用输入法。");
            if(!setUserProfile(true)){
                // The current process can have a cached pre-install TSF list. Verify in a fresh
                // standard-user process, without repeating the registration or enable operation.
                SHELLEXECUTEINFOW statusCheck{sizeof statusCheck};
                statusCheck.fMask=SEE_MASK_NOCLOSEPROCESS|SEE_MASK_NOASYNC|SEE_MASK_FLAG_NO_UI;
                statusCheck.lpFile=self;statusCheck.lpParameters=L"--status";statusCheck.nShow=SW_HIDE;
                DWORD stateCode=0;
                for(DWORD delay:{0u,300u,800u,1500u}){
                    if(delay)Sleep(delay);
                    if(!ShellExecuteExW(&statusCheck))break;
                    AutoHandle reader(statusCheck.hProcess);
                    if(!reader || WaitForSingleObject(reader.h,5000)!=WAIT_OBJECT_0 ||
                       !GetExitCodeProcess(reader.h,&stateCode) || (stateCode!=11 && stateCode!=13))break;
                }
                check(stateCode==12,L"已安装，请在写作程序的「使用说明 → 系统输入法设置」中核对状态。");
            }
            MessageBoxW(nullptr,L"已添加 Wortspur · Deutsch 0.4.1。\n在任务栏切换输入法。微信点「德语」输入，点候选写入草稿。\n\n请保留本安装程序以便卸载。",title,MB_OK);
            return 0;
        }
    }
    ComPtr<ITfInputProcessorProfileMgr> pm;
    ComPtr<ITfCategoryMgr> cm;
    require(profiles(&pm),L"Cannot open Windows input profiles.");
    require(CoCreateInstance(CLSID_TF_CategoryMgr,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&cm)),L"Cannot open Windows input categories.");
    if(remove){
        // Keep every file pinned until the registrations are removed. The receipt goes last,
        // so an interrupted removal can verify the remaining files on the next run.
        std::vector<std::unique_ptr<AutoHandle>> handles;
        for(auto it=files.rbegin();it!=files.rend();++it){
            if(!it->present())continue;
            auto h=std::make_unique<AutoHandle>(CreateFileW(it->path.c_str(),DELETE|GENERIC_READ,0,nullptr,OPEN_EXISTING,
                              FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
            check(bool(*h),L"Close apps using Wortspur and try again. You may need to sign out first.");
            handles.push_back(std::move(h));
        }
        if(profile)require(pm->UnregisterProfile(serviceId,lang,profileId,0),L"Could not remove the TSF profile.");
        check(state(info)==S_FALSE,L"Cannot confirm profile removal. The files and receipt have been kept.");
        ComPtr<IEnumGUID> categories;
        require(cm->EnumCategoriesInItem(serviceId,&categories),L"Could not check the registered keyboard category.");
        GUID g{};ULONG n=0;
        while(categories){
            auto next=categories->Next(1,&g,&n);
            require(next,L"Cannot enumerate installed keyboard categories.");
            if(next==S_FALSE)break;
            check(n==1,L"Unexpected category result.");
            if(g==GUID_TFCAT_TIP_KEYBOARD){
                require(cm->UnregisterCategory(serviceId,GUID_TFCAT_TIP_KEYBOARD,serviceId),L"Could not remove the TSF category.");
                break;
            }
        }
        check((!x64.exists()||x64.erase())&&(!x86.exists()||x86.erase()),L"Could not remove both COM entries.");
        FILE_DISPOSITION_INFO disposition{TRUE};
        for(auto& h:handles) {
            check(SetFileInformationByHandle(h->h,FileDispositionInfo,&disposition,sizeof disposition)!=FALSE,
                  L"Incomplete removal. Close running copies and rerun this same installer.");
            h.reset();
        }
        RemoveDirectoryW(root.c_str());RemoveDirectoryW(other.c_str());
        if(!child)MessageBoxW(nullptr,L"已移除。个人词本和证书信任保持不变。",title,MB_OK);
        return 0;
    }
    bool created64=false,created32=false,key64=false,key32=false,cat=false,reg=false;
    size_t extracted=0;
    try{
        created64=CreateDirectoryW(root.c_str(),nullptr)!=FALSE;
        created32=CreateDirectoryW(other.c_str(),nullptr)!=FALSE;
        check(created64&&created32,L"Cannot create protected program folders.");
        extractAll(files,extracted);
        x64.create(key64);x86.create(key32);
        check(x64.ours()&&x86.ours(),L"COM readback failed.");
        require(cm->RegisterCategory(serviceId,GUID_TFCAT_TIP_KEYBOARD,serviceId),L"Could not register the keyboard category.");
        cat=true;
        require(pm->RegisterProfile(serviceId,lang,profileId,title,(ULONG)wcslen(title),files[1].path.c_str(),
                   (ULONG)files[1].path.size(),0,nullptr,0,FALSE,0),L"Could not register the German input profile.");
        reg=true;
        check(state(info)==S_OK && info.clsid==serviceId && info.guidProfile==profileId,L"TSF readback failed.");
    }catch(...){
        bool clean=true;
        if(reg)clean=SUCCEEDED(pm->UnregisterProfile(serviceId,lang,profileId,0)) && state(info)==S_FALSE;
        if(cat && clean)clean=SUCCEEDED(cm->UnregisterCategory(serviceId,GUID_TFCAT_TIP_KEYBOARD,serviceId));
        if(key32 && clean)clean=x86.erase();
        if(key64 && clean)clean=x64.erase();
        if(clean)clean=undoExtract(files,extracted);
        if(created32 && clean)clean=RemoveDirectoryW(other.c_str())!=FALSE;
        if(created64 && clean)clean=RemoveDirectoryW(root.c_str())!=FALSE;
        error+=clean?L"\nInstallation rolled back.":L"\nRollback incomplete. Inspect the protected folders and registration.";
        throw;
    }
    if(!child)MessageBoxW(nullptr,(L"已注册。请用普通账户打开下面的程序，再点「使用说明 → 系统输入法设置」启用。\n\n"+files[3].path).c_str(),title,MB_OK);
    return 0;
}
int WINAPI wWinMain(HINSTANCE instance,HINSTANCE,LPWSTR raw,int){
    module=instance;
    // Shell launchers can quote a single switch or append whitespace.
    int argc=0;
    auto argv=CommandLineToArgvW(GetCommandLineW(),&argc);
    if(!argv)return 2;
    const Str cmd=argc==2?argv[1]:L"";
    LocalFree(argv);
    const bool verify=cmd==L"--verify-only"||cmd==L"--status";
    if(argc>2 || (argc==2 && !verify && cmd!=L"--install-machine" && cmd!=L"--remove-machine"))return 2;
    CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
    int result=1;
    try{result=run(cmd);}catch(...){
        if(!verify)MessageBoxW(nullptr,error.empty()?L"Setup failed. Inspect the installation before trying again.":error.c_str(),title,MB_OK|MB_ICONWARNING);
    }
    CoUninitialize();
    return result;
}
