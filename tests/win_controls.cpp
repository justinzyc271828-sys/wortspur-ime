// Windows owns the edit control and its TSF store. All focus and text stay in the cloaked test window.
#include "text_store.hpp"
#include <richedit.h>
#include <thread>
#include <chrono>
#include "render.hpp"
#define OK(x) do{HRESULT hr=(x);if(FAILED(hr)){fprintf(stderr,"FAILED %s = %08lX line %d\n",#x,hr,__LINE__);exit(1);}}while(false)
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAILED %s line %d\n",#x,__LINE__);exit(1);}}while(false)
#include "candidates.hpp"
static HWND panel(){return candidate();}
static S read(HWND h){
    wchar_t s[1024]{};GetWindowTextW(h,s,1024);return s;
}
int wmain(int argc,wchar_t** argv){
    CHECK((argc==2 || argc==3) && isolatedFixture());
    const bool installed=argc==3 && !wcscmp(argv[2],L"--installed-dll");
    SetEnvironmentVariableW(L"WORTSPUR_PRIVATE",L"1");
    SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX);
    if(installed){
        HKL layouts[64]{};
        int n=GetKeyboardLayoutList(64,layouts);
        for(int i=0;i<n;i++)if(LOWORD(reinterpret_cast<UINT_PTR>(layouts[i]))==lang){
            CHECK(ActivateKeyboardLayout(layouts[i],0));break;
        }
        CHECK(LOWORD(reinterpret_cast<UINT_PTR>(GetKeyboardLayout(0)))==lang);
    }
    OK(OleInitialize(nullptr));
    {
        auto mod=GetModuleHandleW(nullptr);
        CHECK(LoadLibraryExW(L"msftedit.dll",nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32));
        ComPtr<ITfThreadMgrEx> tm;
        OK(CoCreateInstance(CLSID_TF_ThreadMgr,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&tm)));
        TfClientId app=0;
        OK(tm->ActivateEx(&app,installed?0:TF_TMAE_NOACTIVATEKEYBOARDLAYOUT));
        ComPtr<ITfInputProcessorProfileMgr> pm;
        OK(CoCreateInstance(CLSID_TF_InputProcessorProfiles,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&pm)));
        GUID id{};OK(CoCreateGuid(&id));
        LANGID language=LOWORD(reinterpret_cast<UINT_PTR>(GetKeyboardLayout(0)));
        // A new, isolated desktop has no normal-user TSF list. Use a temporary test profile
        // in both paths. The normal desktop profile is checked separately by installed_win.
        OK(pm->RegisterProfile(serviceId,language,id,title,(ULONG)wcslen(title),argv[1],(ULONG)wcslen(argv[1]),0,nullptr,0,TRUE,TF_RP_LOCALTHREAD));
        OK(pm->ActivateProfile(TF_PROFILETYPE_INPUTPROCESSOR,language,serviceId,id,nullptr,0));
        if(installed){
            wchar_t path[MAX_PATH]{};
            // Another registered edition may already have loaded its own DLL
            // with the same basename. Bind to the reviewed path and check the
            // foreground service GUID separately before issuing any test input.
            auto dll=GetModuleHandleW(argv[1]);
            CHECK(dll && GetModuleFileNameW(dll,path,MAX_PATH));
            CHECK(language==lang && !_wcsicmp(path,argv[1]));
            printf("German thread-local profile, machine COM server loaded from %ls\n",path);
        }
        ComPtr<ITfKeystrokeMgr> km;
        OK(tm.As(&km));
        HWND frame=testSurface(L"STATIC");
        CHECK(frame);
        HWND edit=CreateWindowExW(0,MSFTEDIT_CLASS,L"",WS_CHILD|WS_VISIBLE|ES_MULTILINE|WS_TABSTOP,6,6,660,200,frame,nullptr,mod,nullptr);
        CHECK(edit);
        auto ctf=LoadLibraryExW(L"msctf.dll",nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32);
        auto scope=(decltype(&SetInputScope))GetProcAddress(ctf,"SetInputScope");
        CHECK(scope);
        OK(scope(edit,IS_CHAT));
        SendMessageW(edit,EM_SETEDITSTYLE,SES_USECTF,SES_USECTF);
        SendMessageW(edit,WM_SETFONT,(WPARAM)GetStockObject(DEFAULT_GUI_FONT),TRUE);
        SetActiveWindow(frame);SetFocus(edit);pump(80);
        CHECK(GetFocus()==edit && ownHiddenSurface(frame));
        ComPtr<ITfDocumentMgr> doc;
        ComPtr<ITfContext> ctx;
        OK(tm->GetFocus(&doc));
        if(doc)OK(doc->GetTop(&ctx));
        BOOL focused=FALSE;
        OK(tm->IsThreadFocus(&focused));
        CLSID cur{};
        OK(km->GetForeground(&cur));
        printf("RichEdit: CTF %d OS focus %d document %d context %d service %d\n",
            (SendMessageW(edit,EM_GETEDITSTYLE,0,0)&SES_USECTF)!=0,focused,!!doc,!!ctx,cur==serviceId);
        CHECK(cur==serviceId && ctx);
        if(!focused){
            // This test window never requests foreground focus. Test the late-document path
            // using only the first key callback rather than an artificial thread-focus notification.
            ComPtr<ITfFunctionProvider> service;
            ComPtr<ITfKeyEventSink> keys;
            OK(tm->GetFunctionProvider(serviceId,&service));OK(service.As(&keys));
            BOOL eaten=FALSE;OK(keys->OnTestKeyDown(ctx.Get(),'I',0,&eaten));CHECK(!eaten);
            puts("First printable key tested in the background fixture.");
        }
        auto type=[&](const S& s){
            for(wchar_t ch:s){SendMessageW(edit,WM_CHAR,ch,1);pump(4);}
            pump(80);
            CHECK(read(edit)==s);
            printf("typed %ls, panel=%d\n",s.c_str(),!!panel());
        };
        auto press=[&](UINT key=VK_TAB,bool command=false){
            // This isolated UI thread has no physical keyboard. Bind each
            // synthetic event to its own modifiers (including explicit undo).
            BYTE modifiers[256]{};
            if(command)modifiers[VK_CONTROL]=0x80;
            CHECK(SetKeyboardState(modifiers));
            BOOL test=FALSE,eat=FALSE;
            LPCTSTR route=L"OS keystroke manager";
            const LPARAM flags=1|(MapVirtualKeyW(key,MAPVK_VK_TO_VSC)<<16);
            OK(km->TestKeyDown(key,flags,&test));
            if(test)OK(km->KeyDown(key,flags,&eat));
            if(!test && !focused){
                ComPtr<ITfFunctionProvider> service;
                ComPtr<ITfKeyEventSink> keys;
                OK(tm->GetFunctionProvider(serviceId,&service));
                OK(service.As(&keys));route=L"local TIP callback";
                CHECK(SetKeyboardState(modifiers));
                OK(keys->OnTestKeyDown(ctx.Get(),key,flags,&test));
                if(test){
                    CHECK(SetKeyboardState(modifiers));
                    OK(keys->OnKeyDown(ctx.Get(),key,flags,&eat));
                }
            }
            pump(30);
            printf("Key %02X by %ls tested=%d eaten=%d, result=%ls\n",key,route,test,eat,read(edit).c_str());
            return eat==TRUE;
        };
        auto tab=[&](){return press();};
        auto query=[&](){return openEntry();};
        auto undo=[&](){
            bool eaten=press('Z',true);
            BYTE neutral[256]{};CHECK(SetKeyboardState(neutral));return eaten;
        };
        auto clear=[&](){SetWindowTextW(edit,L"");pump(35);CHECK(ownHiddenSurface(frame)&&read(edit).empty());};
        auto accept=[&](const S& original,const S& result,bool selection,LPCWSTR image){
            clear();
            if(selection){
                SetWindowTextW(edit,original.c_str());pump(30);SendMessageW(edit,EM_SETSEL,0,original.size());
            }else type(original);
            CHECK(preview()&&read(edit)==original);
            if(sizeof(void*)==8&&image)CHECK(printFixture(panel(),image));
            CHECK(tap()&&read(edit)==result);
            CHECK(undo()&&read(edit)==original);
        };
        accept(L"Am Bahnhof kaufe ich coffee",L"Am Bahnhof kaufe ich einen Kaffee",false,L"checks\\context64.bmp");
        accept(L"Nach der Arbeit kauft er coffee",L"Nach der Arbeit kauft er einen Kaffee",false,nullptr);
        accept(L"Gestern ich war in Berlin.",L"Gestern war ich in Berlin.",true,L"checks\\v264.bmp");
        accept(L"Guten Tag! Gestern ich war in Berlin.",L"Guten Tag! Gestern war ich in Berlin.",false,nullptr);
        clear();type(L"Heute ich komme später.");CHECK(preview()&&!press(VK_SPACE)&&!press(VK_RETURN)&&!tab());
        CHECK(read(edit)==L"Heute ich komme später."&&press(VK_ESCAPE));clear();
        accept(L"Ich glaube, dass er kommt morgen.",L"Ich glaube, dass er morgen kommt.",true,L"checks\\sub64.bmp");
        accept(L"Wenn es regnet, wir bleiben drinnen.",L"Wenn es regnet, bleiben wir drinnen.",true,nullptr);
        accept(L"Ich brauche shoujichongdianqi",L"Ich brauche ein Handyladegerät",false,nullptr);
        accept(L"Ich brauche eine neue toothbrush",L"Ich brauche eine neue Zahnbürste",false,nullptr);
        accept(L"Ich kaufe heute yingpan",L"Ich kaufe heute eine Festplatte",false,L"checks\\extra64.bmp");
        clear();type(L"mit yingpan");CHECK(preview()&&!press(VK_SPACE));clear();
        const S correct=L"Ich weiß, dass er heute arbeiten muss.";
        SetWindowTextW(edit,correct.c_str());pump(30);SendMessageW(edit,EM_SETSEL,0,correct.size());
        CHECK(!preview()&&read(edit)==correct);clear();
        for(const S& valid:{S(L"Im Hotel Bellevue gibt es ein Café."),S(L"Es sind mehrere Plätze frei."),S(L"Sie gehört zum Team.")}){
            type(valid);pump(240);CHECK(!panel()&&read(edit)==valid);
            SendMessageW(edit,EM_SETSEL,0,valid.size());
            CHECK(!preview()&&read(edit)==valid);clear();
        }
        puts("PASS no order popup or replacement suggestions for location names, placeholder es and homographs");
        puts("PASS sentence context, word order, click and undo, career and daily nouns, reference cues, quiet correct clauses");
        type(L"Ich fahre mit huoche");
        CHECK(ownHiddenSurface(panel())&&!press(VK_RETURN));
        CHECK(press(VK_SPACE)&&read(edit)==L"Ich fahre mit dem Zug ");
        CHECK(press(VK_BACK)&&read(edit)==L"Ich fahre mit huoche"&&!press(VK_SPACE));
        SetWindowTextW(edit,L"");pump(15);type(L"Ich fahre mit huoche");
        CHECK(panel() && tab() && read(edit)==L"Ich fahre mit dem Zug");
        CHECK(undo() && read(edit)==L"Ich fahre mit huoche");
        SetWindowTextW(edit,L"Ich fahre mit der Zug nach Berlin.");
        SendMessageW(edit,EM_SETSEL,14,21);pump(45);
        CHECK(!press(VK_F2)&&preview()&&tap()&&read(edit)==L"Ich fahre mit dem Zug nach Berlin.");
        CHECK(undo() && read(edit)==L"Ich fahre mit der Zug nach Berlin.");
        SetWindowTextW(edit,L"Ich bin gefahren.");
        SendMessageW(edit,EM_SETSEL,8,16);pump(45);
        auto barHeight=[&](){
            auto window=panel();RECT r{};CHECK(window&&GetClientRect(window,&r));
            return MulDiv(r.bottom,96,GetDpiForWindow(window));
        };
        CHECK(preview()&&tap(false,-145,80)&&barHeight()>190&&GetFocus()==edit);
        CHECK(tap(false,-39,114)&&barHeight()>190&&read(edit)==L"Ich bin gefahren.");
        DWORD from=0,to=0;SendMessageW(edit,EM_GETSEL,(WPARAM)&from,(LPARAM)&to);
        CHECK(from==8&&to==16&&press(VK_ESCAPE)&&read(edit)==L"Ich bin gefahren.");
        for(auto word:{L"Streichhölzern",L"Schmetterlingen",L"geholfen",L"Häusern",L"Überweisung",L"Festplatte"}){
            SetWindowTextW(edit,word);pump(35);SendMessageW(edit,EM_SETSEL,0,-1);
            CHECK(preview()&&tap()&&barHeight()>160&&read(edit)==word&&GetFocus()==edit);
            CHECK(press(VK_ESCAPE)&&!panel());
        }
        puts("PASS seven inline article interactions, expansion, sense change, focus and unchanged range");
        SetWindowTextW(edit,L"Ich helfe dich!");
        SendMessageW(edit,EM_SETSEL,0,15);pump(45);
        CHECK(preview()&&tap()&&read(edit)==L"Ich helfe dir!");
        SetWindowTextW(edit,L"");pump(20);
        type(L"Ich fahre mit hucohe");
        SendMessageW(edit,EM_SETSEL,14,20);CHECK(preview()&&tap()&&read(edit)==L"Ich fahre mit dem Zug");
        SetWindowTextW(edit,L"");pump(20);
        type(L"Ich gehe in chezhan");CHECK(panel() && press(VK_DOWN) && tab() && read(edit)==L"Ich gehe in den Bahnhof");
        SetWindowTextW(edit,L"");pump(20);
        type(L"Ich bestelle coffee");CHECK(press(VK_ESCAPE) && !panel() && !tab());
        SetWindowTextW(edit,L"");pump(30);
        type(L"Ich bestelle coffee");
        CHECK(panel() && tab() && read(edit)==L"Ich bestelle einen Kaffee");
        SetWindowTextW(edit,L"");pump(30);
        type(L"Das ist warm");CHECK(!panel() && !tab());
        SetWindowTextW(edit,L"Hallo! ");SendMessageW(edit,EM_SETSEL,7,7);pump(25);
        CHECK(query() && panel());
        for(auto letter:{'M','I','T',' ','H','U','O','C','H','E'})CHECK(press(letter));
        CHECK(read(edit)==L"Hallo! " && panel());
        CHECK(printFixture(panel(),sizeof(void*)==8?L"checks\\chattrial64.bmp":L"checks\\chattrial32.bmp"));
        CHECK(tap(false,-149,109)&&barHeight()>215&&read(edit)==L"Hallo! "&&GetFocus()==edit);
        CHECK(tap(false,-149,109)&&barHeight()==128);
        CHECK(tap(false,32,56) && read(edit)==L"Hallo! mit dem Zug");
        SetWindowTextW(edit,L"");pump(30);
        CHECK(query() && panel());
        for(auto letter:{'M','I','T',' ','D','I','C','H'})CHECK(press(letter));
        CHECK(read(edit).empty() && panel());
        CHECK(printFixture(panel(),sizeof(void*)==8?L"checks\\pronoun64.bmp":L"checks\\pronoun32.bmp"));
        CHECK(tap(false,35,51)&&read(edit)==L"mit dir");
        SetWindowTextW(edit,L"Hallo! mit dem Zug");SendMessageW(edit,EM_SETSEL,18,18);pump(25);
        CHECK(query() && press('D') && press(VK_ESCAPE) && !panel() && read(edit)==L"Hallo! mit dem Zug");
        const S fluent[]={
            #include "../build/fluent.inc"
        };
        if(GetEnvironmentVariableW(L"WORTSPUR_TIMING",nullptr,0)){
            // Same hidden RichEdit and same running TSF profile. Exclusion uses
            // the companion's opt-out property. This isolates the cost of lookup,
            // not the difference between two vendors' entire input pipelines.
            using namespace std::chrono;
            for(bool enabled:{false,true,true,false,true,false}){
                if(enabled)RemovePropW(frame,noInput);
                else CHECK(SetPropW(frame,noInput,reinterpret_cast<HANDLE>(1)));
                SetWindowTextW(edit,L"");pump(15);
                type(L"Ich fahre mit huoche");
                CHECK(!!panel()==enabled);
                std::vector<double> timings;
                for(const auto& sentence:fluent){
                    SetWindowTextW(edit,L"");pump(8);
                    for(wchar_t ch:sentence){
                        const auto start=steady_clock::now();
                        SendMessageW(edit,WM_CHAR,ch,1);
                        UpdateWindow(edit);
                        timings.push_back(duration<double,std::milli>(steady_clock::now()-start).count());
                        pump(0);
                    }
                    CHECK(read(edit)==sentence);
                }
                std::sort(timings.begin(),timings.end());
                size_t n=timings.size();
                printf("RichEdit %s n=%zu p50=%.3f p95=%.3f p99=%.3f max=%.3f ms\n",
                    enabled?"lookup":"excluded",n,timings[n/2],timings[n*95/100],timings[n*99/100],timings.back());
            }
            CHECK(RemovePropW(frame,noInput));
        }
        int flashes=0,letters=0,overBudget=0;
        ULONGLONG longest=0;
        const bool queued=GetEnvironmentVariableW(L"WORTSPUR_PACED_INPUT",nullptr,0)!=0;
        const DWORD cadence=(queued || GetEnvironmentVariableW(L"WORTSPUR_TYPING_TRIAL",nullptr,0))?95:6;
        DWORD maxScheduledGap=0;
        for(auto& s:fluent){
            SetWindowTextW(edit,L"");pump(12);
            if(queued){
                // Queue ticks only to this test's own thread. Rendering cannot lengthen the
                // typing schedule. The message loop edits our own cloaked RichEdit directly.
                const auto own=GetCurrentThreadId();
                constexpr UINT tick=WM_APP+77;
                std::jthread clock([=,count=s.size()]{
                    auto start=std::chrono::steady_clock::now();
                    for(size_t i=0;i<=count;i++){
                        std::this_thread::sleep_until(start+std::chrono::milliseconds(i*cadence));
                        CHECK(PostThreadMessageW(own,tick,i,0));
                    }
                });
                DWORD last=0;
                size_t index=0;
                while(index<=s.size()){
                    MSG ev{};CHECK(GetMessageW(&ev,nullptr,0,0)>0);
                    if(ev.hwnd || ev.message!=tick){TranslateMessage(&ev);DispatchMessageW(&ev);continue;}
                    CHECK(ev.wParam==index && ownHiddenSurface(frame));
                    if(index){
                        DWORD gap=ev.time-last;
                        maxScheduledGap=(std::max)(maxScheduledGap,gap);
                        if(s[index-1]>L'@'){
                            ++letters;
                            if(panel()){++flashes;if(gap>=180)++overBudget;}
                        }
                    }
                    last=ev.time;
                    if(index<s.size())SendMessageW(edit,WM_CHAR,s[index],1);
                    ++index;
                }
                CHECK(read(edit)==s);continue;
            }
            for(wchar_t ch:s){
                const auto start=GetTickCount64();
                SendMessageW(edit,WM_CHAR,ch,1);
                const auto cost=GetTickCount64()-start;
                // A requested interval includes time already spent dispatching the character.
                pump(cost<cadence?cadence-static_cast<DWORD>(cost):0);
                const auto elapsed=GetTickCount64()-start;
                longest=(std::max)(longest,elapsed);
                if(ch>L'@'){
                    ++letters;
                    if(panel()){
                        printf("Intermediate panel on letter %d, actual interval %llu ms, dispatch %llu ms\n",letters,elapsed,cost);
                        ++flashes;if(elapsed>=180)++overBudget;
                    }
                }
            }
            CHECK(read(edit)==s);
        }
        if(queued)longest=maxScheduledGap;
        printf("German %s input: %d intermediate panels per %d letters at %lu ms target. %d at or above 180 ms. Longest interval %llu ms.\n",queued?"queued":"running",flashes,letters,cadence,overBudget,longest);
        CHECK(!flashes);
        SetWindowTextW(edit,L"");pump(20);
        type(L"bi");CHECK(!panel() && !tab());
        pump(210);CHECK(panel() && tab());
        SetWindowTextW(edit,L"");pump(25);
        type(L"bi");OK(scope(edit,IS_PRIVATE));pump(220);
        CHECK(!panel()&&!tab());
        for(auto sensitive:{IS_DEFAULT,IS_PRIVATE,IS_PASSWORD,IS_EMAIL_SMTPEMAILADDRESS}){
            OK(scope(edit,sensitive));
            SetWindowTextW(edit,L"");pump(30);
            type(L"coffee");CHECK(!panel()&&!tab()&&!query());
        }
        OK(scope(edit,IS_TEXT));
        SetWindowTextW(edit,L"");pump(30);
        type(L"Du read");CHECK(panel() && tab() && read(edit)==L"Du liest");
        SetWindowTextW(edit,L"");pump(30);
        SendMessageW(edit,EM_SETPASSWORDCHAR,L'*',0);
        CHECK(SendMessageW(edit,EM_GETPASSWORDCHAR,0,0));
        type(L"coffee");CHECK(!panel()&&!tab());
        SetWindowTextW(edit,L"");SendMessageW(edit,EM_SETPASSWORDCHAR,0,0);pump(20);
        CHECK(!SendMessageW(edit,EM_GETPASSWORDCHAR,0,0));
        type(L"Du read");CHECK(panel()&&tab()&&read(edit)==L"Du liest");
        puts("PASS per-edit protection restored across mask on and mask off on one control");
        OK(scope(edit,IS_DEFAULT));DestroyWindow(frame);
        OK(pm->DeactivateProfile(TF_PROFILETYPE_INPUTPROCESSOR,language,serviceId,id,nullptr,0));
        OK(pm->UnregisterProfile(serviceId,language,id,TF_URP_LOCALTHREAD));
        OK(tm->Deactivate());
    }
    OleUninitialize();
    puts("PASS real Windows RichEdit, including normal German and a protected field");
}
