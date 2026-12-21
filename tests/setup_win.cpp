// Check the same compiled paths and embedded resources as setup. Never invoke the installer, COM writes or UAC.
#include "../windows/setup.cpp"
#include <filesystem>
#include <string_view>
#define VERIFY(cond) if(!(cond)){fprintf(stderr,"Failure at %d\n",__LINE__);return 1;}
int wmain(int argc,wchar_t** argv){
    VERIFY(argc==4 && !IsUserAnAdmin());
    module=GetModuleHandleW(nullptr);
    VERIFY(SUCCEEDED(CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED)));
    Str expected=Str(argv[2])+L"\\Wortspur 0.4.1",second=Str(argv[3])+L"\\Wortspur 0.4.1";
    for(int i=0;i<100;i++){
        VERIFY(location(FOLDERID_ProgramFilesX64)==expected);
        VERIFY(location(FOLDERID_ProgramFilesX86)==second);
    }
    wprintf(L"Verified destination 1 = %ls\nVerified destination 2 = %ls\n",expected.c_str(),second.c_str());
    VERIFY(run(L"--verify-only")==0);
    for(auto var:{L"ProgramFiles",L"ProgramFiles(x86)"}){
        wchar_t saved[MAX_PATH]{};
        VERIFY(GetEnvironmentVariableW(var,saved,MAX_PATH)>0);
        VERIFY(SetEnvironmentVariableW(var,L"Z:\\invalid-fixture"));
        bool rejected=false;
        try{run(L"--verify-only");}catch(const std::runtime_error&){rejected=true;}
        VERIFY(SetEnvironmentVariableW(var,saved));
        VERIFY(rejected && run(L"--verify-only")==0);
    }
    wprintf(L"PASS both mismatched folders rejected before file or registry writes\n");
    const auto dir=std::filesystem::absolute(argv[1]);
    VERIFY(dir.parent_path()==std::filesystem::current_path()/L"build"/L"win-x64");
    VERIFY(dir.filename().wstring().starts_with(L"files-") && std::filesystem::create_directory(dir));
    const auto local64=dir/L"Program Files"/installName,local32=dir/L"Program Files (x86)"/installName;
    VERIFY(std::filesystem::create_directories(local64) && std::filesystem::create_directories(local32));
    auto files=payload(local64.wstring(),local32.wstring());
    VERIFY(files[4].path==(local64/L"Notices.txt").wstring());
    VERIFY(files[1].path==(local64/L"Wortspur.dll").wstring() && files[2].path==(local32/L"Wortspur.dll").wstring());
    // Refuse a collision after partial extraction. Roll back only the files just created.
    size_t sentinel=0,created=0;
    files[2].extract(sentinel);
    bool failed=false;
    try{extractAll(files,created);}catch(const std::runtime_error&){failed=true;}
    VERIFY(failed && created==2 && undoExtract(files,created));
    VERIFY(!files[0].present() && !files[1].present() && files[2].identical());
    VERIFY(DeleteFileW(files[2].path.c_str()));
    extractAll(files,created);
    VERIFY(created==files.size() && std::all_of(files.begin(),files.end(),[](auto& f){return f.identical();}));
    const auto legal=FindResourceW(module,MAKEINTRESOURCEW(204),RT_RCDATA);
    VERIFY(legal);
    const auto ptr=static_cast<const char*>(LockResource(LoadResource(module,legal)));
    VERIFY(ptr);
    const std::string_view text(ptr,SizeofResource(module,legal));
    for(auto notice:{"Wortspur contributors","MIT License","Marcin Kolny","Fabrice Bellard","UNICODE LICENSE V3","CC BY-SA 4.0"}){
        VERIFY(text.find(notice)!=std::string_view::npos);
    }
    puts("PASS notices for the application, embedded runtime, Unicode and separate dictionaries");
    VERIFY(undoExtract(files,created));
    for(auto& f:files){VERIFY(!f.present());}
    for(auto path:{local32,local64,local32.parent_path(),local64.parent_path(),dir}){VERIFY(std::filesystem::remove(path));}
    CoUninitialize();
    wprintf(L"PASS 100 path cycles, rollback after collision, existing file preserved, ten local payloads and full cleanup\n");
}
