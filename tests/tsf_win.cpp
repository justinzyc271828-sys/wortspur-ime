// A real TSF document manager and ACP store in a new thread. No system profile registration or foreground input.
#include "text_store.hpp"
#include <chrono>
#include <array>
#include "render.hpp"
#include "candidates.hpp"
#define OK(x) do{HRESULT hr=(x);if(FAILED(hr)){fprintf(stderr,"FAILED %s = %08lX line %d\n",#x,hr,__LINE__);exit(1);}}while(false)
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAILED %s line %d\n",#x,__LINE__);exit(1);}}while(false)
int wmain(int argc,wchar_t** argv){
    setvbuf(stdout,nullptr,_IONBF,0);
    const bool chat=argc==3 && !wcscmp(argv[2],L"--transient");
    const bool chromium=argc==3 && !wcscmp(argv[2],L"--chromium");
    CHECK((argc==2 || chat || chromium) && isolatedFixture(true));
    SetEnvironmentVariableW(L"WORTSPUR_PRIVATE",L"1");
    SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX);
    OK(CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED));
    auto dll=LoadLibraryExW(argv[1],nullptr,LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR|LOAD_LIBRARY_SEARCH_SYSTEM32);
    CHECK(dll);
    auto get=(decltype(&DllGetClassObject))GetProcAddress(dll,"DllGetClassObject");
    auto unload=(decltype(&DllCanUnloadNow))GetProcAddress(dll,"DllCanUnloadNow");
    CHECK(get && unload && unload()==S_OK);
    {
        ComPtr<IClassFactory> factory;
        OK(get(serviceId,IID_PPV_ARGS(&factory)));
        ComPtr<ITfTextInputProcessorEx> tip;
        OK(factory->CreateInstance(nullptr,IID_PPV_ARGS(&tip)));
        CHECK(unload()==S_FALSE);
        ComPtr<ITfKeyEventSink> keys;
        ComPtr<ITfTextEditSink> edits;
        ComPtr<ITfThreadMgrEventSink> docs;
        OK(tip.As(&keys));OK(tip.As(&edits));OK(tip.As(&docs));
        ComPtr<ITfThreadMgrEx> tm;
        OK(CoCreateInstance(CLSID_TF_ThreadMgr,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&tm)));
        TfClientId appId=0,tid=0;
        OK(tm->ActivateEx(&appId,TF_TMAE_NOACTIVATEKEYBOARDLAYOUT));
        ComPtr<ITfClientId> id;
        OK(tm.As(&id));
        OK(id->GetClientId(serviceId,&tid));
        ComPtr<ITfDocumentMgr> doc;
        OK(tm->CreateDocumentMgr(&doc));
        TfEditCookie owner=0;
        ComPtr<ITfContext> context;
        ComPtr<Store> store;
        store.Attach(new Store(chat));
        if(chromium){store->transient=true;store->scope=IS_DEFAULT;}
        CHECK(store->wnd && IsWindowVisible(store->wnd));
        OK(doc->CreateContext(appId,0,static_cast<ITextStoreACP*>(store.Get()),&context,&owner));
        OK(doc->Push(context.Get()));
        auto key=[&](WPARAM k,bool control=false){
            BYTE synthetic[256]{};
            if(control)synthetic[VK_CONTROL]=0x80;
            CHECK(SetKeyboardState(synthetic));
            BOOL test=FALSE,eat=FALSE;
            OK(keys->OnTestKeyDown(context.Get(),k,0,&test));
            if(test){
                CHECK(SetKeyboardState(synthetic));
                OK(keys->OnKeyDown(context.Get(),k,0,&eat));
            }
            return eat==TRUE;
        };
        auto set=[&](const S& s,LONG pos=-1){
            // This input queue belongs only to the cloaked test window.
            // Start each synthetic edit with a neutral modifier state.
            BYTE neutral[256]{};CHECK(SetKeyboardState(neutral));
            LONG end=(LONG)store->text.size(),size=(LONG)s.size();
            store->text=s;
            store->a=store->b=pos<0?size:pos;
            TS_TEXTCHANGE delta{0,end,size};
            CHECK(store->sink);
            OK(store->sink->OnTextChange(0,&delta));
            OK(store->sink->OnSelectionChange());
        };
        OK(tip->ActivateEx(tm.Get(),tid,TF_TMAE_SECUREMODE));
        set(L"Ich fahre mit huoche");
        CHECK(!key(VK_TAB));OK(tip->Deactivate());
        ComPtr<ITfDocumentMgr> old,removed;
        OK(tm->AssociateFocus(store->wnd,doc.Get(),&old));
        OK(tm->SetFocus(doc.Get()));
        ComPtr<ITfInputProcessorProfileMgr> pm;
        OK(CoCreateInstance(CLSID_TF_InputProcessorProfiles,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&pm)));
        GUID checkGerman{},test{};OK(CoCreateGuid(&test));OK(CoCreateGuid(&checkGerman));
        OK(pm->RegisterProfile(serviceId,lang,checkGerman,title,(ULONG)wcslen(title),argv[1],(ULONG)wcslen(argv[1]),0,nullptr,0,FALSE,TF_RP_LOCALTHREAD));
        TF_INPUTPROCESSORPROFILE gp{};
        OK(pm->GetProfile(TF_PROFILETYPE_INPUTPROCESSOR,lang,serviceId,checkGerman,nullptr,&gp));
        CHECK(gp.langid==lang && gp.guidProfile==checkGerman && gp.clsid==serviceId);
        OK(pm->UnregisterProfile(serviceId,lang,checkGerman,TF_URP_LOCALTHREAD));
        // Exercise routing under the thread's existing language. Never switch the user's layout.
        LANGID language=LOWORD(reinterpret_cast<UINT_PTR>(GetKeyboardLayout(0)));
        OK(pm->RegisterProfile(serviceId,language,test,title,(ULONG)wcslen(title),argv[1],(ULONG)wcslen(argv[1]),0,nullptr,0,TRUE,TF_RP_LOCALTHREAD));
        OK(pm->ActivateProfile(TF_PROFILETYPE_INPUTPROCESSOR,language,serviceId,test,nullptr,0));
        ComPtr<ITfKeystrokeMgr> km;
        OK(tm.As(&km));
        CLSID active{};
        OK(km->GetForeground(&active));CHECK(active==serviceId);
        ComPtr<ITfFunctionProvider> provider;
        OK(tm->GetFunctionProvider(serviceId,&provider));
        OK(provider.As(&keys));OK(provider.As(&docs));
        BOOL focus=FALSE;OK(tm->IsThreadFocus(&focus));
        printf("German profile read back. Local-thread TIP active under %04x. System focus %d, using activated key callbacks.\n",language,focus);
        if(inactiveDesktop()){
            // There is no foreground keyboard on a noninteractive desktop.
            pump(420);OK(keys->OnSetFocus(TRUE));OK(docs->OnSetFocus(doc.Get(),doc.Get()));
            puts("Inactive desktop, synthetic TSF focus on our test document");
        }
        if(chat){
            SetFocus(store->wnd);CHECK(GetFocus()==store->wnd);
            OK(tm->SetFocus(doc.Get()));
            TF_STATUS info{};OK(context->GetStatus(&info));
            CHECK(info.dwStaticFlags&TF_SS_TRANSITORY);
            const int before=store->reads;
            set(L"Hallo! ");
            CHECK(!key(VK_TAB) && store->reads==before);
            OK(docs->OnSetFocus(doc.Get(),doc.Get()));pump(330);
            CHECK(!key(VK_F2)&&candidate(true));
            CHECK(printFixture(candidate(true),sizeof(void*)==8?L"checks\\entry64.bmp":L"checks\\entry32.bmp"));
            CHECK(tap(true,15,14)&&candidate());
            // A live draft stays at the same insertion point. The control
            // deliberately makes GetTextExt slow while typing the first key.
            const int geometry=store->geometry;
            store->layoutDelay=30;
            auto start=std::chrono::steady_clock::now();
            CHECK(key('M'));
            const auto firstKey=std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now()-start).count();
            store->layoutDelay=0;
            for(char k:std::string("IT "))CHECK(key(k));
            const int extra=store->geometry-geometry;
            printf("Draft first key with delayed layout %.3f ms, geometry calls over four keys %d\n",firstKey,extra);
            CHECK(!extra);
            store->busy=true;
            OK(docs->OnSetFocus(doc.Get(),doc.Get()));
            store->busy=false;pump(120);
            CHECK(candidate());
            ComPtr<ITfThreadFocusSink> thread;
            OK(provider.As(&thread));OK(thread->OnSetThreadFocus());
            CHECK(candidate());
            ComPtr<ITfDocumentMgr> other;OK(tm->CreateDocumentMgr(&other));
            ComPtr<ITfContext> outside;TfEditCookie cookie=0;
            OK(other->CreateContext(appId,0,nullptr,&outside,&cookie));
            OK(other->Push(outside.Get()));
            CHECK(candidate());
            OK(other->Pop(TF_POPF_ALL));
            CHECK(candidate()&&store->geometry==geometry);
            puts("PASS one draft across a busy repeated focus, repeated thread focus and unrelated document push/pop");
            OK(store->sink->OnLayoutChange(TS_LC_CHANGE,1));
            OK(store->sink->OnLayoutChange(TS_LC_CHANGE,1));
            for(char k:std::string("HUOCHE"))CHECK(key(k));
            CHECK(store->geometry==geometry+1);
            CHECK(store->reads==before && store->text==L"Hallo! ");
            CHECK(tap(false,24,55) && store->text==L"Hallo! mit dem Zug");
            const auto afterInsert=store->reads;
            CHECK(afterInsert-before==store->blockedReads && store->writes==1);
            store->unscoped=false;store->scope=IS_PRIVATE;
            OK(store->sink->OnAttrsChange(0,(LONG)store->text.size(),1,&GUID_PROP_INPUTSCOPE));
            pump(240);const bool privateKey=key(VK_F2)||candidate(true);
            printf("Transient after write: private key=%d, readbacks refused=%d, writes=%d\n",privateKey,store->blockedReads,store->writes);
            CHECK(!privateKey && store->reads==afterInsert);
            puts("PASS transient custom control with no scope or layout, pointer-only input, no host text supplied, one insert and private refusal");
        }else{
            SetFocus(store->wnd);CHECK(ownHiddenSurface(store->wnd)&&GetFocus()==store->wnd);
            OK(tm->SetFocus(doc.Get()));
            set(L"Ich fahre mit huoche");
            // Give the real, nonblocking cold-start path a bounded chance to
            // publish its first result. Warm edits below remain synchronous.
            for(int i=0;i<50&&!candidate();i++)pump(20);
            BOOL observed=FALSE;
            OK(keys->OnTestKeyDown(context.Get(),VK_TAB,0,&observed));
            printf("Host-generated TSF update, candidate visible = %d, store reads = %d\n",observed,store->reads);
            CHECK(observed);
            HWND panel=nullptr;
            EnumThreadWindows(GetCurrentThreadId(),[](HWND h,LPARAM out)->BOOL {
                wchar_t name[96]{}; GetClassNameW(h,name,96);
                if(!wcscmp(name,L"Wortspur.Candidate.741c54a1"))*(HWND*)out=h;
                return TRUE;
            },(LPARAM)&panel);
            CHECK(ownHiddenSurface(panel) && IsWindowVisible(panel) && GetWindow(panel,GW_OWNER)==store->wnd);
            CHECK(!(GetWindowLongPtrW(panel,GWL_EXSTYLE)&WS_EX_TOPMOST));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\panel64.bmp":L"checks\\panel32.bmp"));
            auto input=set;
            input(L"Ich fahre mit huoche");
            CHECK(!key(VK_RETURN) && !key(VK_SPACE));
            CHECK(key(VK_TAB));
            CHECK(store->text==L"Ich fahre mit dem Zug" && store->a==21 && store->b==21);
            CHECK(store->writes==1);
            CHECK(key('Z',true));
            CHECK(store->text==L"Ich fahre mit huoche");
            auto select=[&](LONG a,LONG b){
                store->a=a;store->b=b;OK(store->sink->OnSelectionChange());
            };
            input(L"Ich fahre mit der Zug nach Berlin.");
            select(14,21);
            CHECK(!key(VK_TAB) && !key(VK_F2) && preview() && IsWindowVisible(panel));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\grammar64.bmp":L"checks\\grammar32.bmp"));
            CHECK(!key(VK_TAB)&&tap() && store->text==L"Ich fahre mit dem Zug nach Berlin.");
            CHECK(key('Z',true));
            CHECK(store->text==L"Ich fahre mit der Zug nach Berlin.");
            input(L"Ich möchte einen Termin ");
            CHECK(!candidate()&&!key(VK_TAB)&&!key(VK_SPACE));
            CHECK(preview()&&GetFocus()==store->wnd&&!key(VK_TAB)&&!key(VK_SPACE)&&!key(VK_RETURN));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\chunk64.bmp":L"checks\\chunk32.bmp"));
            const int beforeChunk=store->writes;
            CHECK(tap(false,-95,76)&&store->writes==beforeChunk&&GetFocus()==store->wnd);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\chunkread64.bmp":L"checks\\chunkread32.bmp"));
            CHECK(tap(false,246,30)&&store->text==L"Ich möchte einen Termin verschieben"&&store->writes==beforeChunk+1);
            CHECK(key(VK_BACK)&&store->text==L"Ich möchte einen Termin ");
            input(L"Ich möchte einen Termin ");input(L"Ich möchte einen Termin ändern.");
            pump(390);CHECK(!candidate()&&store->text==L"Ich möchte einen Termin ändern.");
            input(L"Ich habe gestern gegangen.");
            CHECK(preview()&&!key(VK_RETURN)&&!key(VK_TAB));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\aux64.bmp":L"checks\\aux32.bmp"));
            CHECK(tap()&&store->text==L"Ich bin gestern gegangen.");
            CHECK(key('Z',true)&&store->text==L"Ich habe gestern gegangen.");
            puts("PASS click-only phrase completion, inline example, alternate pick, Backspace, stale timeout and auxiliary repair");
            input(L"Ich möchte ein Kaffee.");
            CHECK(preview()&&!key(VK_SPACE));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\order64.bmp":L"checks\\order32.bmp"));
            CHECK(tap()&&store->text==L"Ich möchte einen Kaffee.");
            CHECK(key('Z',true)&&store->text==L"Ich möchte ein Kaffee.");
            input(L"Wir hätten gern ein großen Tisch.");
            CHECK(preview()&&tap()&&store->text==L"Wir hätten gern einen großen Tisch.");
            input(L"Ich möchte ein Arzt werden.");pump(300);CHECK(!candidate());
            puts("PASS article and adjective in requests, exact undo and predicate exception");
            input(L"Ich fahre mit der Zug nach Berlin.");
            select(14,21);CHECK(preview());select(14,17);CHECK(!key(VK_TAB));
            CHECK(store->text==L"Ich fahre mit der Zug nach Berlin.");
            input(L"Ich bin gefahren.");select(8,16);
            CHECK(preview() && IsWindowVisible(panel));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\lookup64.bmp":L"checks\\lookup32.bmp"));
            const auto unchanged=store->writes;
            auto panelHeight=[&](){
                RECT area{};CHECK(candidate()&&GetClientRect(panel,&area));
                return MulDiv(area.bottom,96,GetDpiForWindow(panel));
            };
            CHECK(tap(false,-148,78)&&panelHeight()>190);
            CHECK(store->a==8&&store->b==16&&GetFocus()==store->wnd&&store->writes==unchanged);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\read64.bmp":L"checks\\read32.bmp"));
            CHECK(tap(false,40,151)&&panelHeight()>190&&store->text==L"Ich bin gefahren."&&store->writes==unchanged);
            CHECK(tap(false,-46,114)&&panelHeight()>190&&store->writes==unchanged);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\sense64.bmp":L"checks\\sense32.bmp"));
            CHECK(tap(false,-148,78)&&panelHeight()==96);
            CHECK(tap()&&panelHeight()>190&&store->writes==unchanged);
            CHECK(key(VK_ESCAPE) && !key(VK_TAB) && store->writes==unchanged);
            input(L"Streichhölzern");select(0,14);
            CHECK(preview()&&tap()&&panelHeight()>190&&store->text==L"Streichhölzern"&&store->writes==unchanged);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\match64.bmp":L"checks\\match32.bmp"));
            select(0,0);CHECK(!candidate()&&store->writes==unchanged);
            input(L"Bank");select(0,4);
            CHECK(preview()&&tap(false,279,22)&&panelHeight()>190&&store->text==L"Bank");
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\bench64.bmp":L"checks\\bench32.bmp"));
            CHECK(tap(false,45,22)&&panelHeight()>190&&store->writes==unchanged);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\bank64.bmp":L"checks\\bank32.bmp"));
            store->scope=IS_PASSWORD;int guarded=store->reads;
            CHECK(tap(false,45,22)&&!candidate()&&store->reads==guarded&&store->writes==unchanged);
            store->scope=chromium?IS_DEFAULT:IS_TEXT;
            puts("PASS inline two-sense reading, article body, German inflection, Bank senses and private-scope refusal");
            input(L"Ich bin gefahren.");
            select(16,16);select(8,16);CHECK(preview() && tap(false,-26,-14) && key(VK_ESCAPE));
            select(16,16);select(8,16);CHECK(preview());select(0,0);
            CHECK(!IsWindowVisible(panel)&&store->writes==unchanged);
            input(L"shu");CHECK(preview()&&IsWindowVisible(panel));
            RECT tiles{};GetClientRect(panel,&tiles);
            SendMessageW(panel,WM_RBUTTONDOWN,MK_RBUTTON,MAKELPARAM(tiles.right/2,tiles.bottom/4));
            SendMessageW(panel,WM_RBUTTONUP,0,MAKELPARAM(tiles.right/2,tiles.bottom/4));
            CHECK(key(VK_TAB)&&store->text==L"Das Buch");
            puts("PASS explicit panel invalidated on cursor movement and right click expands the pointed sense");
            input(L"Eine Festplatte.");select(5,15);
            const auto noEdit=store->writes;
            CHECK(preview()&&IsWindowVisible(panel));
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\reference64.bmp":L"checks\\reference32.bmp"));
            CHECK(tap()&&store->text==L"Eine Festplatte."&&store->writes==noEdit);
            input(L"mit yingpan");select(4,11);
            CHECK(!key(VK_TAB)&&preview()&&tap()&&store->text==L"mit der Festplatte");
            input(L"Ich helfe dich!");select(0,15);
            CHECK(preview()&&tap()&&store->text==L"Ich helfe dir!");
            input(L"Ich helfe dich!");store->a=0;store->b=15;
            TS_TEXTCHANGE simultaneous{0,15,15};
            OK(store->sink->OnTextChange(0,&simultaneous));
            CHECK(preview()&&tap()&&store->text==L"Ich helfe dir!");
            input(L"Ich bin gefahren.");store->layout=false;select(8,16);
            store->layout=true;OK(store->sink->OnLayoutChange(TS_LC_CHANGE,1));
            CHECK(preview()&&key(VK_ESCAPE)&&store->text==L"Ich bin gefahren.");
            puts("PASS combined selection-and-text notification and late selection geometry");
            {
                input(L"【mit huoche】、",11);
                CHECK(tap()&&store->text==L"【mit dem Zug】、");
                input(L"【mit dich】、");select(0,(LONG)store->text.size());
                CHECK(preview()&&tap()&&store->text==L"【mit dir】、");
                input(L"【】、");select(0,3);
                CHECK(!preview()&&!key(VK_TAB)&&store->text==L"【】、");
                puts("PASS mixed punctuation preserves all delimiters and corrects only intended content");
            }
            input(L"Ich fahre mit der Zug nach Berlin.");select(0,(LONG)store->text.size());
            CHECK(preview()&&tap()&&store->text==L"Ich fahre mit dem Zug nach Berlin.");
            input(L"Liebe Grüße, Du kommt.");select(13,21);
            CHECK(preview());store->text[14]=L'a';
            // The editor must announce its change. Without OnTextChange, even a new
            // independent ITfRange read returned the old spelling in this fixture.
            const auto writesAtEdit=store->writes;
            TS_TEXTCHANGE replacement{14,15,15};
            OK(store->sink->OnTextChange(0,&replacement));
            CHECK(!key(VK_TAB) && store->writes==writesAtEdit);
            input(L"Ich fahre mit huoche.");select(14,20);
            CHECK(preview() && tap() && store->text==L"Ich fahre mit dem Zug.");
            input(S(80,L'x')+L" Zug");select(0,84);CHECK(!preview()&&!key(VK_TAB));
            input(L"www.huoche");select(4,10);CHECK(!preview()&&!key(VK_TAB));
            puts("PASS selected lookup, bounded grammar repair, undo, stale endpoints and private context");
            const S longLine=S(107,L'a')+L" Ich habe eine ";
            input(longLine+L"question");
            CHECK(key(VK_TAB) && store->text==longLine+L"Frage");
            CHECK(key('Z',true));
            CHECK(store->text==longLine+L"question");
            input(L"Du read");
            RECT first{},second{};
            CHECK(GetWindowRect(panel,&first));store->scroll=65;
            OK(store->sink->OnLayoutChange(TS_LC_CHANGE,1));
            CHECK(GetWindowRect(panel,&second)&&second.top==first.top+65);
            store->scroll=0;
            CHECK(key(VK_TAB) && store->text==L"Du liest");
            input(L"Ich fahre mit hucohe");select(14,20);
            CHECK(!key(VK_F2)&&preview()&&tap()&&store->text==L"Ich fahre mit dem Zug");
            auto startQuery=[&](){
                BYTE neutral[256]{};CHECK(SetKeyboardState(neutral));
                const bool ordinary=store->scope==IS_TEXT||store->scope==IS_DEFAULT;
                if(ordinary){
                    store->scope=IS_CHAT;
                    OK(store->sink->OnAttrsChange(0,(LONG)store->text.size(),1,&GUID_PROP_INPUTSCOPE));
                }
                OK(docs->OnSetFocus(doc.Get(),doc.Get()));
                const bool opened=openEntry();
                CHECK(SetKeyboardState(neutral));
                return opened;
            };
            auto letters=[&](const char* raw){
                for(;*raw;raw++)CHECK(key(*raw==' '?VK_SPACE:toupper((unsigned char)*raw)));
            };
            SetFocus(store->wnd);CHECK(GetFocus()==store->wnd);
            input(L"Hallo! ");
            MONITORINFO monitor{sizeof monitor};
            CHECK(GetMonitorInfoW(MonitorFromWindow(store->wnd,MONITOR_DEFAULTTONEAREST),&monitor));
            store->xOffset=monitor.rcWork.right-170;
            RECT single{},many{};
            CHECK(startQuery() && GetWindowRect(panel,&single));
            letters("mit huoche");
            CHECK(GetWindowRect(panel,&many) && single.left==many.left && single.top==many.top);
            CHECK(key(VK_ESCAPE) && store->text==L"Hallo! ");
            store->xOffset=0;
            puts("PASS stable right-edge anchor from one to three composer candidates");
            input(L"Hallo! ");CHECK(startQuery());letters("mit huoche");
            const int chatWrites=store->writes,chatReads=store->reads;
            CHECK(tap(false,-149,109)&&panelHeight()>215&&store->text==L"Hallo! ");
            CHECK(store->writes==chatWrites&&store->reads==chatReads&&GetFocus()==store->wnd);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\chatread64.bmp":L"checks\\chatread32.bmp"));
            CHECK(tap(false,53,179)&&store->writes==chatWrites&&store->reads==chatReads);
            CHECK(tap(false,-43,142)&&store->writes==chatWrites&&store->reads==chatReads);
            CHECK(tap(false,-149,109)&&panelHeight()==128&&store->writes==chatWrites);
            CHECK(tap(false,-149,109)&&panelHeight()>215);
            CHECK(key(VK_SPACE)&&panelHeight()==128&&store->writes==chatWrites&&store->text==L"Hallo! ");
            CHECK(key(VK_BACK)&&tap(false,45,51)&&store->text==L"Hallo! mit dem Zug"&&store->writes==chatWrites+1);
            puts("PASS inline chat reading, previous draft retained, no host text reads, no early insertion, single click writes once");
            input(L"");CHECK(startQuery());letters("du ");
            const int refocusReads=store->reads, refocusWrites=store->writes;
            OK(docs->OnSetFocus(doc.Get(),doc.Get()));
            CHECK(candidate()&&store->reads==refocusReads&&store->writes==refocusWrites);
            letters("bin");CHECK(key(VK_RIGHT));
            CHECK(store->text.empty()&&key(VK_TAB)&&store->text==L"du bist");
            input(L"");CHECK(startQuery());letters("mit ");
            const int pasteReads=store->reads;
            CHECK(key('V',true)&&store->text.empty());
            letters("huoche");CHECK(store->text.empty()&&store->reads==pasteReads);
            CHECK(key(VK_TAB)&&store->text==L"mit dem Zug");
            puts("PASS identical focus callback preserves a valid draft, blocked paste consumes no subsequent letter");
            input(L"");CHECK(startQuery());letters("du bi");pump(320);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\verb64.bmp":L"checks\\verb32.bmp"));
            CHECK(tap(false,35,55)&&store->text==L"du bist");
            input(L"");CHECK(startQuery());letters("mit zhanghao");
            CHECK(key(VK_SPACE)&&key(VK_TAB)&&store->text==L"mit zhanghao ");
            input(L"");CHECK(startQuery());letters("ich nehme den ditie");
            CHECK(tap(false,38,56)&&store->text==L"ich nehme die U-Bahn");
            input(L"");CHECK(startQuery());letters("du ");store->scope=IS_PASSWORD;
            const int guardedReads=store->reads;
            OK(docs->OnSetFocus(doc.Get(),doc.Get()));pump(240);
            CHECK(!candidate()&&!candidate(true)&&store->reads==guardedReads&&store->text.empty());
            store->scope=IS_CHAT;
            input(L"Start ");CHECK(startQuery());letters("du ");store->a=store->b=0;
            OK(docs->OnSetFocus(doc.Get(),doc.Get()));
            CHECK(!candidate()&&store->text==L"Start ");
            for(bool mask:{false,true}){
                input(L"Start ");CHECK(startQuery());letters("du bi");
                const int reads=store->reads,writes=store->writes;
                store->busy=true;OK(docs->OnSetFocus(doc.Get(),doc.Get()));
                CHECK(candidate());
                if(mask)store->scope=IS_PASSWORD;else store->a=store->b=0;
                store->busy=false;pump(200);
                CHECK(!candidate()&&store->text==L"Start "&&store->reads==reads&&store->writes==writes);
                store->scope=IS_CHAT;
            }
            input(L"Start ");CHECK(startQuery());letters("du bi");
            store->busy=true;OK(docs->OnSetFocus(doc.Get(),doc.Get()));pump(400);
            store->busy=false;CHECK(!candidate()&&store->text==L"Start ");
            input(L"Start ");CHECK(startQuery());letters("du bi");
            ComPtr<ITfContext> over;TfEditCookie overCookie=0;
            OK(doc->CreateContext(appId,0,nullptr,&over,&overCookie));
            OK(doc->Push(over.Get()));CHECK(!candidate());
            OK(doc->Pop(0));CHECK(!candidate()&&store->text==L"Start ");
            puts("PASS masked or moved busy draft, persistent refusal and active context replacement cancel safely");
            puts("PASS paused verb, ambiguous literal, article repair, focus callbacks still cancel at a changed scope or caret");
            input(L"");CHECK(startQuery());letters("mit huo");pump(340);
            CHECK(tap(false,28,52)&&store->text==L"mit dem Zug");
            input(L"");CHECK(startQuery());letters("ich will einen termin ");
            const int privateReads=store->reads;
            pump(340);CHECK(store->text.empty()&&store->reads==privateReads);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\hintchat64.bmp":L"checks\\hintchat32.bmp"));
            CHECK(tap(false,389,53)&&store->text==L"ich will einen termin absagen");
            input(L"");CHECK(startQuery());letters("ich will einen termin yuyue");
            CHECK(key(VK_SPACE)&&store->text.empty()&&key(VK_BACK)&&store->text.empty());
            CHECK(tap(false,30,56)&&store->text==L"ich will einen termin vereinbaren");
            input(L"");CHECK(startQuery());letters("ich bin weg");
            CHECK(tap(false,30,56)&&store->text==L"ich bin weg");
            puts("PASS short pinyin, chat phrase preview, third choice, exact pinyin Space and verbatim text");
            auto startShort=[&](){
                input(L"");CHECK(startQuery());
                RECT start{},after{};CHECK(GetWindowRect(panel,&start));
                for(auto ch:std::string("MIT HU")){
                    auto handled=key(ch);
                    if(!handled)printf("Short cue rejected at synthetic step %c. Visible=%d, same focus=%d\n",ch,!!candidate(),GetFocus()==store->wnd);
                    CHECK(handled);CHECK(GetWindowRect(panel,&after));
                    CHECK(EqualRect(&start,&after)&&store->text.empty());
                }
            };
            for(bool paused:{false,true}){
                startShort();if(paused)pump(320);
                CHECK(key(VK_TAB)&&store->text==L"mit dem See");
                startShort();if(paused)pump(320);
                const auto advanced=key(VK_DOWN),accepted=key(VK_TAB);
                if(store->text!=L"mit einem See")printf("Second choice paused=%d down=%d tab=%d fixture=%ls focus=%d\n",paused,advanced,accepted,store->text.c_str(),GetFocus()==store->wnd);
                CHECK(advanced&&accepted&&store->text==L"mit einem See");
                startShort();if(paused)pump(320);
                CHECK(key(VK_RIGHT)&&store->text.empty()&&key(VK_TAB)&&store->text==L"mit dem See");
            }
            startShort();
            SendMessageW(panel,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(35,54));
            pump(285);CHECK(store->text.empty());
            // A real modifier action is handled by the key path. An explicitly
            // validated mouse release alone must not depend on an old key state.
            BYTE oldModifier[256]{};
            oldModifier[VK_MENU]=0x80;CHECK(SetKeyboardState(oldModifier));
            SendMessageW(panel,WM_LBUTTONUP,0,MAKELPARAM(35,54));
            oldModifier[VK_MENU]=0;CHECK(SetKeyboardState(oldModifier));
            if(store->text!=L"mit hu")printf("held click expected literal, length=%zu panel=%d local focus=%d\n",store->text.size(),!!candidate(),GetFocus()==store->wnd);
            CHECK(store->text==L"mit hu");
            startShort();oldModifier[VK_MENU]=0x80;CHECK(SetKeyboardState(oldModifier));
            BOOL eaten=TRUE;OK(keys->OnTestKeyDown(context.Get(),'X',0,&eaten));
            oldModifier[VK_MENU]=0;CHECK(SetKeyboardState(oldModifier));
            CHECK(!eaten&&store->text.empty()&&!candidate());
            puts("PASS pointer release keeps its target and real Alt shortcuts pass to the host");
            for(const POINT edge:std::array<POINT,4>{{{-1,48},{900,48},{75,-1},{510,300}}}){
                startShort();
                SendMessageW(panel,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(35,54));
                SendMessageW(panel,WM_LBUTTONUP,0,MAKELPARAM(edge.x,edge.y));
                CHECK(store->text.empty()&&candidate()&&key(VK_ESCAPE));
            }
            startShort();letters("oche");pump(260);CHECK(tap(false,25,54)&&store->text==L"mit dem Zug");
            startShort();CHECK(key(VK_ESCAPE));pump(270);CHECK(!candidate()&&store->text.empty());
            startShort();store->busy=true;pump(234);store->busy=false;pump(250);
            CHECK(tap(false,25,54)&&store->text==L"mit dem See");
            startShort();store->scope=IS_PASSWORD;const int noPrivateReads=store->reads;
            pump(300);CHECK(!candidate()&&store->text.empty()&&store->reads==noPrivateReads);
            store->scope=IS_CHAT;
            input(L"Hallo! ");CHECK(startQuery());letters("mit hu");store->a=store->b=0;
            pump(300);CHECK(!candidate()&&store->text==L"Hallo! ");
            input(L"Hallo! ");CHECK(startQuery());letters("mit hu");
            OK(keys->OnSetFocus(FALSE));pump(310);CHECK(!candidate()&&store->text==L"Hallo! ");
            OK(keys->OnSetFocus(TRUE));input(L"Hallo! ");
            puts("PASS constant chat width, immediate and paused Tab, arrows, held click, stale timer, busy store, private scope, moved caret and focus");
            const int beforeReads=store->reads;
            CHECK(startQuery() && IsWindowVisible(panel));
            letters("mit huoche");
            CHECK(store->text==L"Hallo! " && beforeReads==store->reads);
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\compose64.bmp":L"checks\\compose32.bmp"));
            CHECK(key(VK_RETURN) && store->text==L"Hallo! ");
            CHECK(key(VK_TAB) && store->text==L"Hallo! mit dem Zug");
            input(L"");CHECK(startQuery());letters("mit huoche");CHECK(key(VK_RIGHT));
            CHECK(IsWindowVisible(panel)&&store->text.empty());
            letters("nach muenchen");
            CHECK(printFixture(panel,sizeof(void*)==8?L"checks\\continuation64.bmp":L"checks\\continuation32.bmp"));
            CHECK(key(VK_TAB)&&store->text==L"mit dem Zug nach München");
            input(L"");CHECK(startQuery());
            letters("mit huoche nach muenchen");
            CHECK(store->text.empty()&&tap(false,40,52)&&store->text==L"mit dem Zug nach München");
            input(L"");CHECK(startQuery());letters("mit huoche nach muenchen");
            CHECK(tap(false,-119,12)&&store->text==L"mit huoche nach muenchen");
            puts("PASS natural multi-cue spacing and recovery of the full literal chat draft");
            input(L"");CHECK(startQuery());
            CHECK(!key(VK_F1)&&!key(VK_F2)&&!key(VK_F24));
            letters("mit huoche");
            const int prior=store->writes;
            CHECK(!key(VK_F2)&&tap(false,338,53)&&store->text.empty()&&store->writes==prior);
            letters("nach muenchen");
            CHECK(!key(VK_F8)&&tap(false,50,55)&&store->text==L"mit einem Zug nach München"&&store->writes==prior+1);
            input(L"");CHECK(startQuery());letters("mit huoche");
            CHECK(tap(false,-71,12)&&store->text.empty()&&tap(false,-119,12)&&store->text==L"mit huoche");
            input(L"");CHECK(startQuery());letters("mit huoche");
            CHECK(tap(false,-18,12)&&store->text.empty()&&!candidate());
            puts("PASS function keys delivered to host, second choice pointer-only continuation, privacy toggle, original and close");
            input(L"");CHECK(startQuery());letters("mit huoche");CHECK(key(VK_RIGHT)&&key(VK_BACK));
            CHECK(key(VK_DOWN)&&key(VK_TAB)&&store->text==L"mit einem Zug");
            input(L"");CHECK(startQuery());letters("mit huoche");CHECK(key(VK_RIGHT)&&key(VK_TAB));
            CHECK(store->text==L"mit dem Zug");
            input(L"");CHECK(startQuery());letters("mit huoche");CHECK(key(VK_RIGHT));letters("nach muenchen");
            CHECK(key(VK_ESCAPE)&&store->text.empty());
            input(L"");CHECK(startQuery());letters("ich helfe dich heute");CHECK(key(VK_OEM_PERIOD));
            CHECK(key(VK_TAB)&&store->text==L"ich helfe dir heute.");
            puts("PASS multi-cue continuation, rollback, cancellation, trailing separator and punctuated grammar");
            input(L"");CHECK(startQuery());letters("ice 123");
            CHECK(key(VK_TAB) && store->text==L"ice 123");
            input(L"");CHECK(startQuery());
            for(int i=0;i<97;i++)CHECK(key('X'));
            CHECK(key(VK_TAB) && store->text.empty() && IsWindowVisible(panel));
            CHECK(key(VK_BACK) && key(VK_TAB) && store->text==S(96,L'x'));
            input(L"");CHECK(startQuery());letters("abc");CHECK(key(VK_LEFT));
            CHECK(!key(VK_F2)&&key(VK_TAB) && store->text.empty() && key(VK_ESCAPE));
            puts("PASS explicit digits, limit and unsupported keys cannot silently drop text before commit");
            input(L"Hallo! ");CHECK(startQuery());letters("coff");CHECK(key(VK_ESCAPE));
            CHECK(store->text==L"Hallo! " && !key(VK_TAB));
            CHECK(startQuery());letters("kaffee");OK(keys->OnSetFocus(FALSE));OK(keys->OnSetFocus(TRUE));
            CHECK(!key(VK_TAB) && store->text==L"Hallo! ");
            CHECK(startQuery());letters("hello");store->a=store->b=0;
            CHECK(key(VK_TAB) && store->text==L"Hallo! ");
            CHECK(startQuery());letters("coffee");store->scope=IS_PASSWORD;
            CHECK(key(VK_TAB) && store->text==L"Hallo! " && !IsWindowVisible(panel));
            store->scope=IS_TEXT;store->a=0;store->b=3;
            CHECK(!startQuery() && store->text==L"Hallo! ");
            input(L"Hallo! ");CHECK(startQuery());letters("coffee");store->reject=true;
            CHECK(key(VK_TAB)&&store->text==L"Hallo! ");
            store->reject=false;CHECK(key(VK_ESCAPE));
            input(L"Hallo! ");CHECK(startQuery());
            letters("mit ");store->busy=true;letters("huoche");CHECK(key(VK_TAB)&&IsWindowVisible(panel));
            CHECK(key(VK_RETURN)&&store->text==L"Hallo! ");
            store->busy=false;
            CHECK(key(VK_TAB)&&store->text==L"Hallo! mit dem Zug");
            input(L"Hallo! ");CHECK(startQuery());letters("coffee");
            auto child=CreateWindowExW(0,L"EDIT",L"",WS_VISIBLE|WS_CHILD,0,0,10,10,store->wnd,nullptr,GetModuleHandleW(nullptr),nullptr);
            CHECK(child);SetFocus(child);CHECK(GetFocus()==child);
            SendMessageW(panel,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(5,45));
            SendMessageW(panel,WM_LBUTTONUP,0,MAKELPARAM(5,45));
            CHECK(store->text==L"Hallo! " && !IsWindowVisible(panel));
            SetFocus(store->wnd);
            OK(docs->OnSetFocus(doc.Get(),doc.Get()));pump(260);CHECK(candidate(true));
            SetFocus(child);CHECK(GetFocus()==child);
            if(candidate(true))CHECK(tap(true,19,13));
            CHECK(!candidate()&&store->text==L"Hallo! ");
            SetFocus(store->wnd);
            input(L"Ich bin gefahren.");select(8,16);SetFocus(child);
            auto readBefore=store->reads;
            CHECK(!preview()&&store->reads==readBefore);
            SetFocus(store->wnd);input(L"Ich helfe dich!");select(0,15);CHECK(preview());
            auto lastWrites=store->writes;
            SetFocus(child);readBefore=store->reads;
            if(candidate())CHECK(tap());
            CHECK(store->writes==lastWrites&&store->reads==readBefore&&store->text==L"Ich helfe dich!");
            SetFocus(store->wnd);DestroyWindow(child);
            puts("PASS changed child focus cancels the chat entry, pending selection and visible suggestion before reading or editing");
            input(L"Ich fahre mit huoche");
            OK(keys->OnSetFocus(FALSE));OK(keys->OnSetFocus(TRUE));
            CHECK(!key(VK_TAB)&&!key(VK_F2));select(14,20);CHECK(preview()&&tap()&&store->text==L"Ich fahre mit dem Zug");
            input(L"Ich bestelle coffee.");
            CHECK(!key(VK_TAB));
            input(L"Ich bestelle coffee.",19);
            CHECK(key(VK_TAB) && store->text==L"Ich bestelle einen Kaffee.");
            input(L"Ich warte auf 火车");CHECK(key(VK_TAB) && store->text==L"Ich warte auf den Zug");
            input(L"Ich bin in chezhan");CHECK(key(VK_TAB) && store->text==L"Ich bin im Bahnhof");
            input(L"Ich gehe in chezhan");CHECK(key(VK_DOWN) && key(VK_TAB) && store->text==L"Ich gehe in den Bahnhof");
            input(L"Du read");CHECK(tap(false,-24,-14)&&tap(false,-24,-14)&&key(VK_TAB) && store->text==L"Du liest");
            input(L"Ich fahre mit huoche"); CHECK(key(VK_ESCAPE)&&!key(VK_TAB));
            input(L"Ich fahre mit huoche"); store->a=store->b=0;CHECK(!key(VK_TAB));
            // Two locations with identical 96-character prefixes and 14-character suffixes.
            const S phrase=S(98,' ')+L"Ich fahre mit huoche";
            input(phrase+phrase+S(15,' '),(LONG)phrase.size());
            CHECK(IsWindowVisible(panel));
            store->a=store->b=(LONG)phrase.size()*2;
            OK(store->sink->OnSelectionChange());
            CHECK(!key(VK_TAB));
            // Chrome and embedded editors can announce the edit before its coordinates exist.
            DestroyCaret(); // Simulate a browser with no native Win32 caret.
            store->layout=false;
            input(L"Ich fahre mit huoche");CHECK(!key(VK_TAB));
            store->layout=true;OK(store->sink->OnLayoutChange(TS_LC_CHANGE,1));
            CHECK(key(VK_TAB) && store->text==L"Ich fahre mit dem Zug");
            store->layout=false;input(L"Ich trinke coffee");
            store->scope=IS_PASSWORD;store->layout=true;
            const int priorReads=store->reads;
            OK(store->sink->OnLayoutChange(TS_LC_CHANGE,1));
            CHECK(!key(VK_TAB) && store->reads==priorReads);
            store->scope=IS_TEXT;
            input(L"Ich fahre mit huoche"); store->reject=true;CHECK(!key(VK_TAB));store->reject=false;
            input(L"Ich fahre mit huoche");OK(keys->OnSetFocus(FALSE));CHECK(!key(VK_TAB));OK(keys->OnSetFocus(TRUE));
            for(auto scope:{IS_PASSWORD,IS_PRIVATE,IS_NUMERIC_PASSWORD,IS_NUMERIC_PIN,IS_ALPHANUMERIC_PIN,IS_ALPHANUMERIC_PIN_SET,IS_EMAIL_SMTPEMAILADDRESS}){
                store->scope=scope;
                int n=store->reads;
                CHECK(!startQuery() && !key(VK_F2));
                input(L"secret huoche");
                CHECK(store->reads==n);
                select(7,13);
                CHECK(!key(VK_F2)&&!startQuery());
                if(key(VK_TAB) || store->reads!=n) {fprintf(stderr,"scope=%d unexpected read delta=%d\n",scope,store->reads-n);return 2;}
            }
            puts("PASS no text requests for caret and selection on all seven protected scopes");
            store->scope=IS_TEXT;
            CHECK(SetPropW(store->wnd,noInput,reinterpret_cast<HANDLE>(1)));
            const auto n=store->reads;
            input(L"Ich trinke coffee");CHECK(!key(VK_TAB)&&store->reads==n);
            RemovePropW(store->wnd,noInput);
            ShowWindow(store->wnd,SW_HIDE);
            input(L"Ich trinke coffee");CHECK(!key(VK_TAB)&&store->reads==n);
            ShowWindow(store->wnd,SW_SHOWNOACTIVATE);
            store->readonly=true;input(L"du read");CHECK(!key(VK_TAB));store->readonly=false;
            input(L"Du drive");CHECK(key(VK_TAB) && store->text==L"Du fährst");
            // Include real host change notifications, synchronous painting in the cloaked fixture,
            // the active TIP callbacks and a read/write edit session. No physical keystroke or network I/O.
            for(auto silent:{L"Das ist warm",L"Das ist modern",L"Bitte normal",L"Das ist intelligent",L"Heute ist es mild"}){
                input(silent);CHECK(!key(VK_TAB));
            }
            const S before[]={L"Ich fahre mit huoche",L"Du read",L"Ich bestelle coffee",L"mit dem tongshi"};
            const S after[]={L"Ich fahre mit dem Zug",L"Du liest",L"Ich bestelle einen Kaffee",L"mit dem Kollegen"};
            std::array<double,240> elapsed{},notify{},draw{},commit{};
            for(int i=0;i<(int)elapsed.size();i++){
                const auto begin=std::chrono::steady_clock::now();
                input(before[i%4]);
                const auto shown=std::chrono::steady_clock::now();
                CHECK(IsWindowVisible(panel));UpdateWindow(panel);
                const auto painted=std::chrono::steady_clock::now();
                CHECK(key(VK_TAB));CHECK(store->text==after[i%4]);
                const auto end=std::chrono::steady_clock::now();
                using ms=std::chrono::duration<double,std::milli>;
                elapsed[i]=ms(end-begin).count();
                notify[i]=ms(shown-begin).count();draw[i]=ms(painted-shown).count();commit[i]=ms(end-painted).count();
            }
            std::sort(elapsed.begin(),elapsed.end());
            printf("240 TSF changes + paints + selections + readback p50 %.3f ms p95 %.3f ms p99 %.3f ms\n",
                elapsed[120],elapsed[228],elapsed[237]);
            auto stage=[](const char* name,auto& times){
                std::sort(times.begin(),times.end());
                printf("%s p50 %.3f ms p95 %.3f ms p99 %.3f ms max %.3f ms\n",name,times[120],times[228],times[237],times[239]);
            };
            stage("notify+show",notify);stage("paint",draw);stage("commit+read",commit);
            input(L"Du drive");OK(docs->OnSetFocus(nullptr,doc.Get()));CHECK(!key(VK_TAB));
        }
        SetFocus(nullptr);
        OK(tm->AssociateFocus(store->wnd,old.Get(),&removed));
        OK(tm->SetFocus(nullptr));
        OK(doc->Pop(TF_POPF_ALL));
        OK(pm->DeactivateProfile(TF_PROFILETYPE_INPUTPROCESSOR,language,serviceId,test,nullptr,0));
        OK(pm->UnregisterProfile(serviceId,language,test,TF_URP_LOCALTHREAD));
        CHECK(km->GetForeground(&active)!=S_OK||active!=serviceId);
        OK(tm->Deactivate());
    }
    CHECK(unload()==S_OK);
    CHECK(FreeLibrary(dll));
    CoUninitialize();
    printf("PASS TSF %zu-bit factory, activation, real ACP edits and readback, selection, rejection, focus, privacy and unload\n",sizeof(void*)*8);
}
