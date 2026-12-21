#include "text_store.hpp"
#include "render.hpp"
#include "../windows/pad.cpp"
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAILED %s line %d\n",#x,__LINE__);return 100;}}while(false)
int wmain() {
    if(GetEnvironmentVariableW(L"WORTSPUR_DPI96_TEST",nullptr,0))SetThreadDpiAwarenessContext(DPI_AWARENESS_CONTEXT_UNAWARE);
    if(!isolatedFixture())return 91;
    CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
    module=GetModuleHandleW(nullptr);
    InitCommonControls();
    Pad p(true);
    HWND window=CreateDialogParamW(module,MAKEINTRESOURCEW(101),nullptr,Pad::dialog,(LPARAM)&p);
    if(!window)return 92;
    BOOL on=TRUE;
    if(FAILED(DwmSetWindowAttribute(window,DWMWA_CLOAK,&on,sizeof on)) || !ownHiddenSurface(window))return 95;
    ShowWindow(window,SW_SHOWNOACTIVATE);
    auto bounds=[&](int id){
        RECT r{},a{};
        GetClientRect(window,&r);GetWindowRect(p.ctrl(id),&a);
        MapWindowPoints(nullptr,window,reinterpret_cast<POINT*>(&a),2);
        printf("dpi=%u client=%ldx%ld id=%d box=%ld %ld %ld %ld\n",GetDpiForWindow(window),r.right,r.bottom,id,a.left,a.top,a.right,a.bottom);
    };
    bounds(101);bounds(226);bounds(303);bounds(406);
    if(!printFixture(window,L"checks\\pad.bmp",true))return 93;
    p.choose(0);
    if(!printFixture(window,L"checks\\saved-win.bmp",true))return 95;
    p.command(227,BN_CLICKED);
    CHECK(p.page==2&&value(p.ctrl(401)).find(L"火车")!=Text::npos);
    auto train=p.saved;
    p.showPage(0);
    p.clearDraft();CHECK(value(p.ctrl(draft)).empty());
    p.clearDraft();CHECK(value(p.ctrl(draft))==L"Ich fahre mit dem Zug");
    p.say(draft,L"Ich bin gefahren.");SendMessageW(p.ctrl(draft),EM_SETSEL,8,16);
    SendMessageW(p.ctrl(draft),WM_KEYUP,VK_RIGHT,0);
    CHECK(!p.rows.empty()&&!p.key(p.ctrl(draft),VK_F2));
    CHECK(p.data.engine.call({L"list"})["items"]["length"].number()==1);
    p.choose(0);
    CHECK(value(p.ctrl(draft))==L"Ich bin gefahren."&&!p.saved.empty());
    for(auto term:{L"coffee",L"computer"}){
        auto choice=p.data.engine.at(term,L"",0,true).front();
        CHECK(p.data.update({L"help",choice.id,choice.form})["dirty"].yes());
    }
    CHECK(p.data.update({L"typed",L"Kaffee"})["dirty"].yes());
    p.showPage(1);
    CHECK(p.entries.size()==4);
    if(!printFixture(window,L"checks\\book-win.bmp",true))return 94;
    auto csv=p.csv();
    CHECK(csv.find("der Zug")!=std::string::npos&&csv.find("Ich bin")==std::string::npos);
    p.command(308,BN_CLICKED);CHECK(p.entries.size()==3);
    p.say(search,L"火车");CHECK(p.entries.size()==1&&p.entries[0].id==train);
    CHECK(printFixture(window,L"checks\\filter-win.bmp",true));
    p.say(search,L"zÜgE");CHECK(p.entries.size()==1&&p.entries[0].id==train);
    p.say(search,L"WORT_XXX");CHECK(p.entries.empty());
    CHECK(printFixture(window,L"checks\\empty-win.bmp",true));
    p.command(306,BN_CLICKED);p.say(search,L"Festplatte");
    CHECK(!p.key(p.ctrl(search),VK_F2)&&p.searching&&p.entries.size()==1);
    CHECK(p.entries[0].id==L"r:Festplatte"&&p.data.engine.call({L"size"})["count"].number()==4);
    CHECK(printFixture(window,L"checks\\dictionary-win.bmp",true));
    p.command(310,BN_CLICKED);
    CHECK(IsWindowVisible(p.ctrl(311))&&!IsWindowVisible(p.ctrl(301))&&value(p.ctrl(311)).find(L"Festplatte")!=Text::npos);
    CHECK(p.data.engine.call({L"size"})["count"].number()==4);
    CHECK(printFixture(window,L"checks\\dictionary-reading.bmp",true));
    p.command(304,BN_CLICKED);CHECK(p.searching&&p.notes.empty());
    p.command(304,BN_CLICKED);CHECK(!p.searching);
    p.say(search,L"Festplatte");p.command(303,BN_CLICKED);
    CHECK(!p.searching&&p.entries.size()==1&&p.entries[0].id==L"r:Festplatte"&&p.entries[0].help==1);
    p.say(search,L"");p.command(306,BN_CLICKED);
    p.showPage(2,train);
    if(!printFixture(window,L"checks\\quiz-win.bmp",true))return 95;
    p.say(answer,L"den Zug");p.check(false);
    if(!printFixture(window,L"checks\\feedback-win.bmp",true))return 96;
    CHECK(p.last&&value(p.ctrl(406))==L"完成");
    p.check(false);CHECK(p.page==1);
    p.showPage(0);p.say(draft,L"Ich möchte einen Termin yuyue");
    SendMessageW(p.ctrl(draft),EM_SETSEL,-1,-1);
    const auto len=GetWindowTextLengthW(p.ctrl(draft));SendMessageW(p.ctrl(draft),EM_SETSEL,len,len);
    p.refresh();CHECK(p.rows.size()==1&&p.rows.front().text==L"vereinbaren");
    CHECK(printFixture(window,L"checks\\pair-win.bmp",true));
    p.choose(0);CHECK(value(p.ctrl(draft))==L"Ich möchte einen Termin vereinbaren");
    const auto chunk=p.saved;
    CHECK(chunk==L"x:einen Termin vereinbaren:约定时间");
    p.showPage(1);p.say(search,L"vereinbaren");CHECK(p.entries.size()==1);
    p.command(310,BN_CLICKED);CHECK(value(p.ctrl(311)).find(L"beim Arzt")!=Text::npos);
    CHECK(printFixture(window,L"checks\\pair-book.bmp",true));
    p.command(304,BN_CLICKED);p.say(search,L"");p.showPage(2,chunk);
    CHECK(value(p.ctrl(401)).find(L"Wir möchten … vereinbaren.")!=Text::npos);
    CHECK(printFixture(window,L"checks\\pair-quiz.bmp",true));
    p.say(answer,L"ein Termin");p.check(false);
    CHECK(value(p.ctrl(409)).find(L"einen Termin")!=Text::npos);
    CHECK(printFixture(window,L"checks\\pair-result.bmp",true));
    p.showPage(0);p.say(draft,L"Ich fahre mit huoche");
    SendMessageW(p.ctrl(draft),EM_SETSEL,20,20);p.refresh();
    auto minimum=p.frame(624,456);
    SetWindowPos(window,nullptr,0,0,minimum.right,minimum.bottom,SWP_NOMOVE|SWP_NOACTIVATE|SWP_NOZORDER);
    for(int i:{2,1,0}){
        p.showPage(i);
        RECT client{};GetClientRect(window,&client);
        std::vector<RECT> boxes;
        for(HWND h=GetWindow(window,GW_CHILD);h;h=GetWindow(h,GW_HWNDNEXT))if(IsWindowVisible(h)){
            RECT r{},overlap{};GetWindowRect(h,&r);
            MapWindowPoints(nullptr,window,reinterpret_cast<POINT*>(&r),2);
            CHECK(r.left>=0&&r.top>=0&&r.right<=client.right&&r.bottom<=client.bottom);
            for(auto other:boxes)CHECK(!IntersectRect(&overlap,&other,&r));
            boxes.push_back(r);
        }
    }
    CHECK(printFixture(window,L"checks\\small-win.bmp",true));
    puts("PASS clear and restore, explicit unchanged lookup, jump to recall, list search, filters, CSV and minimum size on all pages");
    DestroyWindow(window);
    CoUninitialize();
    return 0;
}
