// Negative control. All text comes from the fixed corpus. No desktop key events or other windows.
#include "text_store.hpp"
#include <richedit.h>
#include <imm.h>
#include <psapi.h>
#include <chrono>
#include <cstdio>
#include <array>
#include "candidates.hpp"
#define CHECK(expr) do{if(!(expr)){fprintf(stderr,"Failure line %d: %s\n",__LINE__,#expr);return 2;}}while(false)
using Clock=std::chrono::steady_clock;
static long long us(Clock::time_point a,Clock::time_point b){return std::chrono::duration_cast<std::chrono::microseconds>(b-a).count();}
struct Event{int run,line,step;long long dispatch,paint,drain,ping;ULONG64 cycles;DWORD faults;};
int wmain(int argc,wchar_t**argv){
    CHECK(argc==5&&!IsUserAnAdmin());
    const S mode=argv[1];int cadence=_wtoi(argv[2]),loops=_wtoi(argv[3]);
    CHECK((mode==L"plain"||mode==L"rich"||mode==L"null")&&cadence>=0&&cadence<=200&&loops>0&&loops<=16);
    CHECK(ImmDisableIME(GetCurrentThreadId()));
    CHECK(isolatedFixture());
    CHECK(LoadLibraryExW(L"msftedit.dll",nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32));
    HWND frame=testSurface(L"STATIC");CHECK(frame);
    const auto cls=mode==L"rich"?MSFTEDIT_CLASS:L"EDIT";
    auto edit=CreateWindowExW(0,cls,L"",WS_CHILD|WS_VISIBLE|ES_MULTILINE|WS_TABSTOP,6,6,660,200,frame,nullptr,GetModuleHandleW(nullptr),nullptr);
    CHECK(edit);
    if(mode==L"rich"){
        SendMessageW(edit,EM_SETEDITSTYLE,0,SES_USECTF);
        CHECK(!(SendMessageW(edit,EM_GETEDITSTYLE,0,0)&SES_USECTF));
    }
    SendMessageW(edit,WM_SETFONT,(WPARAM)GetStockObject(DEFAULT_GUI_FONT),TRUE);
    SetActiveWindow(frame);SetFocus(edit);pump(150);
    CHECK(GetFocus()==edit&&ownHiddenSurface(frame)&&!GetModuleHandleW(L"Wortspur.dll"));
    const S lines[]={
        #include "../build/fluent.inc"
    };
    std::vector<Event> events;
    events.reserve(7000);
    for(int run=0;run<loops;run++){
        int line=0;
        for(auto& s:lines){
            SetWindowTextW(edit,L"");pump(12);
            CHECK(ownHiddenSurface(frame)&&GetFocus()==edit&&!GetModuleHandleW(L"Wortspur.dll"));
            auto epoch=Clock::now();int step=0;
            for(auto ch:s){
                auto due=epoch+std::chrono::milliseconds(cadence*step);
                while(cadence&&Clock::now()<due)pump(1);
                PROCESS_MEMORY_COUNTERS m1{sizeof m1},m2{sizeof m2};
                CHECK(GetProcessMemoryInfo(GetCurrentProcess(),&m1,sizeof m1));
                ULONG64 p{},q{};QueryThreadCycleTime(GetCurrentThread(),&p);
                auto a=Clock::now();
                SendMessageW(edit,mode==L"null"?WM_NULL:WM_CHAR,ch,1);
                auto b=Clock::now();UpdateWindow(edit);
                auto c=Clock::now();pump(0);
                auto d=Clock::now();
                QueryThreadCycleTime(GetCurrentThread(),&q);
                CHECK(GetProcessMemoryInfo(GetCurrentProcess(),&m2,sizeof m2));
                auto e=Clock::now();SendMessageW(edit,WM_NULL,0,0);auto f=Clock::now();
                events.push_back({run,line,step++,us(a,b),us(b,c),us(c,d),us(e,f),q-p,m2.PageFaultCount-m1.PageFaultCount});
            }
            wchar_t buf[800]{};GetWindowTextW(edit,buf,800);
            CHECK(mode==L"null"?!*buf:s==buf);
            ++line;
        }
        printf("Round %d verified %zu\n",run,events.size());fflush(stdout);
    }
    CHECK(ownHiddenSurface(frame)&&!GetModuleHandleW(L"Wortspur.dll"));
    CHECK(DestroyWindow(frame));
    FILE *log=nullptr;CHECK(!_wfopen_s(&log,argv[4],L"wb"));
    fprintf(log,"run,line,step,dispatch,paint,drain,emptyMessage,cycles,faults\n");
    for(auto& e:events)fprintf(log,"%d,%d,%d,%lld,%lld,%lld,%lld,%llu,%lu\n",e.run,e.line,e.step,e.dispatch,e.paint,e.drain,e.ping,e.cycles,e.faults);
    CHECK(!fclose(log));
    puts("PASS private IME-disabled thread, no Wortspur module, fixed corpus read back");
}
