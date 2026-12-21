// Local Windows latency benchmark. No foreground activation, physical events, or personal text.
// Post-layout German characters let Microsoft Pinyin and the German service see identical content.
#include "text_store.hpp"
#include <richedit.h>
#include <chrono>
#include <array>
#include <cstdio>
#define OK(expr) do{auto res=(expr);if(FAILED(res)){fprintf(stderr,"Failure line %d 0x%08lX: %s\n",__LINE__,res,#expr);return 2;}}while(false)
#define CHECK(expr) do{if(!(expr)){fprintf(stderr,"Failure line %d: %s\n",__LINE__,#expr);return 2;}}while(false)
#include "candidates.hpp"
using Clock=std::chrono::steady_clock;
static long long us(Clock::time_point a,Clock::time_point b){return std::chrono::duration_cast<std::chrono::microseconds>(b-a).count();}
struct Sample {
    int run,line,step,kind;
    long long late,dispatch,paint,drain;
    unsigned long long cycles;
    long long tick=0;
    std::array<long long,16> parts{};
};
static S read(HWND edit){wchar_t b[800]{};GetWindowTextW(edit,b,800);return b;}
int wmain(int argc,wchar_t** argv){
    CHECK(argc==6&&isolatedFixture()&&!IsUserAnAdmin());
    const S mode=argv[1];
    const bool microsoft=mode==L"pinyin",installed=mode==L"installed",excluded=mode==L"excluded";
    const bool local=mode==L"probe"||mode==L"candidate"||mode==L"baseline";
    CHECK(microsoft||installed||excluded||local);
    int cadence=_wtoi(argv[2]),loops=_wtoi(argv[3]);
    CHECK(cadence>=0&&cadence<=200&&loops>0&&loops<=16);
    SetEnvironmentVariableW(L"WORTSPUR_PRIVATE",L"1");
    SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX);
    const auto previous=GetKeyboardLayout(0);
    auto language=microsoft?LANGID(0x0804):lang;
    const bool registered=microsoft||installed||excluded;
    if(registered){
        HKL hkl[64]{};const int n=GetKeyboardLayoutList(64,hkl);
        for(int i=0;i<n;i++)if(LOWORD(reinterpret_cast<UINT_PTR>(hkl[i]))==language){CHECK(ActivateKeyboardLayout(hkl[i],0));break;}
        CHECK(LOWORD(reinterpret_cast<UINT_PTR>(GetKeyboardLayout(0)))==language);
    }else language=LOWORD(reinterpret_cast<UINT_PTR>(previous));
    OK(OleInitialize(nullptr));
    {
        CHECK(LoadLibraryExW(L"msftedit.dll",nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32));
        ComPtr<ITfThreadMgrEx> tm;
        OK(CoCreateInstance(CLSID_TF_ThreadMgr,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&tm)));
        TfClientId app=0;
        OK(tm->ActivateEx(&app,registered?0:TF_TMAE_NOACTIVATEKEYBOARDLAYOUT));
        ComPtr<ITfInputProcessorProfileMgr> pm;
        OK(CoCreateInstance(CLSID_TF_InputProcessorProfiles,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&pm)));
        GUID cls=serviceId,profile=profileId;
        if(microsoft){
            OK(CLSIDFromString(L"{81D4E9C9-1D3B-41BC-9E6C-4B40BF79E35E}",&cls));
            OK(CLSIDFromString(L"{FA550B04-5AD7-411F-A5AC-CA038EC515D7}",&profile));
        }
        if(local){
            OK(CoCreateGuid(&profile));
            OK(pm->RegisterProfile(cls,language,profile,title,(ULONG)wcslen(title),argv[4],(ULONG)wcslen(argv[4]),0,nullptr,0,TRUE,TF_RP_LOCALTHREAD));
        }
        auto started=Clock::now();
        OK(pm->ActivateProfile(TF_PROFILETYPE_INPUTPROCESSOR,language,cls,profile,nullptr,0));
        auto activated=Clock::now();
        TF_INPUTPROCESSORPROFILE current{};OK(pm->GetActiveProfile(GUID_TFCAT_TIP_KEYBOARD,&current));
        // Thread-local test registrations can be absent from the user profile
        // enumeration. Their actual key sink, path and edit are checked below.
        if(registered)CHECK(current.clsid==cls&&current.guidProfile==profile);
        using Probe=void(__cdecl*)(long long*);
        Probe probe=nullptr;
        if(!microsoft){
            auto server=GetModuleHandleW(argv[4]);wchar_t path[MAX_PATH]{};
            CHECK(server&&GetModuleFileNameW(server,path,MAX_PATH)&&!_wcsicmp(path,argv[4]));
            probe=(Probe)GetProcAddress(server,"WortspurTestStages");
            if(mode==L"probe")CHECK(probe);
        }
        ComPtr<ITfKeystrokeMgr> km;OK(tm.As(&km));
        HWND frame=testSurface(L"STATIC");CHECK(frame);
        if(excluded)CHECK(SetPropW(frame,noInput,reinterpret_cast<HANDLE>(1)));
        auto edit=CreateWindowExW(0,MSFTEDIT_CLASS,L"",WS_CHILD|WS_VISIBLE|ES_MULTILINE|WS_TABSTOP,6,6,660,200,frame,nullptr,GetModuleHandleW(nullptr),nullptr);
        CHECK(edit);
        auto scope=(decltype(&SetInputScope))GetProcAddress(GetModuleHandleW(L"msctf.dll"),"SetInputScope");
        CHECK(scope);OK(scope(edit,IS_TEXT));
        SendMessageW(edit,EM_SETEDITSTYLE,SES_USECTF,SES_USECTF);
        SendMessageW(edit,WM_SETFONT,(WPARAM)GetStockObject(DEFAULT_GUI_FONT),TRUE);
        SetActiveWindow(frame);SetFocus(edit);pump(150);
        CHECK(GetFocus()==edit&&ownHiddenSurface(frame));
        ComPtr<ITfDocumentMgr> doc;OK(tm->GetFocus(&doc));CHECK(doc);
        ComPtr<ITfContext> ctx;OK(doc->GetTop(&ctx));CHECK(ctx);
        CLSID foreground{};auto front=km->GetForeground(&foreground);
        BOOL focused=FALSE;OK(tm->IsThreadFocus(&focused));
        printf("target=%ls bits=%zu activation_us=%lld profile=%d sink=%d hr=%08lx focused=%d\n",mode.c_str(),sizeof(void*)*8,us(started,activated),current.clsid==cls,foreground==cls,front,focused);
        fflush(stdout);
        CHECK(front==S_OK&&foreground==cls);
        if(!focused&&!microsoft){
            ComPtr<ITfFunctionProvider> fp;ComPtr<ITfKeyEventSink> sink;
            OK(tm->GetFunctionProvider(cls,&fp));OK(fp.As(&sink));
            BOOL consumed=FALSE;OK(sink->OnTestKeyDown(ctx.Get(),'I',0,&consumed));CHECK(!consumed);
        }
        const S lines[]={
            #include "../build/fluent.inc"
        };
        // Two independent processes can share a target schedule. The
        // measured start skew is exported alongside every observation.
        wchar_t tick[32]{};
        const bool paired=GetEnvironmentVariableW(L"WORTSPUR_LAB_START",tick,32)>0;
        const auto wait=_wtoi64(tick)-static_cast<long long>(GetTickCount64());
        if(paired)CHECK(cadence&&loops==1&&wait>=0&&wait<15000);
        const auto epoch0=Clock::now()+std::chrono::milliseconds(paired?wait:0);
        // In a loaded session a single shared epoch can leave the two
        // editors seconds apart. Optionally wait for both before each key.
        wchar_t token[33]{};
        const auto length=GetEnvironmentVariableW(L"WORTSPUR_LAB_SYNC",token,33);
        const bool together=length!=0;
        if(together)CHECK(paired&&length==32&&wcsspn(token,L"0123456789abcdef")==32);
        auto event=[&](int slot)->HANDLE{
            if(!together)return nullptr;
            const S name=S(L"Local\\WortspurTest-")+token+std::to_wstring(slot);
            return CreateEventW(nullptr,FALSE,FALSE,name.c_str());
        };
        // Alternate auto-reset event pairs so a fast peer cannot consume
        // the following character's notification before both have arrived.
        AutoHandle one(event(0)),two(event(1)),three(event(2)),four(event(3));
        if(together)CHECK(one&&two&&three&&four);
        HANDLE gates[]={one.h,two.h,three.h,four.h};
        auto earliest=epoch0;
        printf("synchronized=%d\n",together);
        size_t offset=0;
        std::vector<Sample> all;
        for(int run=0;run<loops;run++){
            int line=0;
            for(const auto& sentence:lines){
                SetWindowTextW(edit,L"");pump(12);CHECK(ownHiddenSurface(frame)&&GetFocus()==edit);
                auto epoch=paired?epoch0+std::chrono::milliseconds(cadence*offset):Clock::now();
                offset+=sentence.size()+1;
                int step=0;
                for(auto ch:sentence){
                    const auto due=together?earliest:epoch+std::chrono::milliseconds(cadence*step);
                    while(cadence&&Clock::now()<due)pump(1);
                    if(together){
                        const int slot=(all.size()%2?2:0)+int(microsoft);
                        CHECK(SetEvent(gates[slot]));
                        CHECK(WaitForSingleObject(gates[slot^1],10000)==WAIT_OBJECT_0);
                    }
                    Sample x{run,line,step++,int(ch==L' '?1:ch<=L'@'?2:0)};
                    if(probe)probe(nullptr);
                    ULONG64 cpu1=0,cpu2=0;QueryThreadCycleTime(GetCurrentThread(),&cpu1);
                    auto a=Clock::now();
                    SendMessageW(edit,WM_CHAR,ch,1);
                    auto b=Clock::now();
                    UpdateWindow(edit);
                    auto c=Clock::now();
                    pump(0);
                    auto d=Clock::now();
                    if(together)earliest=a+std::chrono::milliseconds(cadence);
                    QueryThreadCycleTime(GetCurrentThread(),&cpu2);
                    x.late=cadence?us(due,a):0;
                    x.dispatch=us(a,b);x.paint=us(b,c);x.drain=us(c,d);x.cycles=cpu2-cpu1;
                    if(probe)probe(x.parts.data());
                    x.tick=us(Clock::time_point(),a);
                    all.push_back(x);
                }
                CHECK(read(edit)==sentence);
                line++;
            }
            printf("round=%d exact chars=%zu\n",run,all.size());fflush(stdout);
        }
        if(!microsoft){
            SetWindowTextW(edit,L"");pump(30);
            for(auto c:S(L"Ich fahre mit huoche")){SendMessageW(edit,WM_CHAR,c,1);pump(3);}
            pump(60);CHECK(!!candidate()!=excluded);
            if(!excluded)CHECK(tap()&&read(edit)==L"Ich fahre mit dem Zug");
        }
        CHECK(km->GetForeground(&foreground)==S_OK&&foreground==cls);
        if(registered)CHECK(pm->GetActiveProfile(GUID_TFCAT_TIP_KEYBOARD,&current)==S_OK&&current.clsid==cls&&current.guidProfile==profile);
        CHECK(ownHiddenSurface(frame));
        FILE* file=nullptr;
        CHECK(!_wfopen_s(&file,argv[5],L"wb"));
        fprintf(file,"run,line,step,kind,late,dispatch,paint,drain,cycles,endEdit,layout,frame,scope,geometry,js,spelling,draw,activate,onEditCalls,lookupCalls,scopeCalls,geometryCalls,init,storage,paintPanel,tick\n");
        for(auto& x:all){
            fprintf(file,"%d,%d,%d,%d,%lld,%lld,%lld,%lld,%llu",x.run,x.line,x.step,x.kind,x.late,x.dispatch,x.paint,x.drain,x.cycles);
            for(auto n:x.parts)fprintf(file,",%lld",n);
            fprintf(file,",%lld\n",x.tick);
        }
        fclose(file);
        OK(scope(edit,IS_DEFAULT));DestroyWindow(frame);
        if(local){
            OK(pm->DeactivateProfile(TF_PROFILETYPE_INPUTPROCESSOR,language,cls,profile,nullptr,0));
            OK(pm->UnregisterProfile(cls,language,profile,TF_URP_LOCALTHREAD));
        }
        OK(tm->Deactivate());
    }
    OleUninitialize();
    if(registered)ActivateKeyboardLayout(previous,0);
    puts("PASS active TSF profile and matching RichEdit text");
}
