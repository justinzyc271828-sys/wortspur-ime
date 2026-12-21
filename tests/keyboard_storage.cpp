// Exercise only a disposable store supplied by the test driver. The original
// source book and the owner's data directory are never opened in this test.
#include "typing.hpp"
#include <chrono>
#include <barrier>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <thread>
using namespace wort;
using namespace std::chrono;
#define CHECK(x) do{if(!(x)){fprintf(stderr,"Failed line %d: %s\n",__LINE__,#x);return 2;}}while(false)
int wmain(int argc,wchar_t**argv){
    CHECK(argc==2&&!IsUserAnAdmin());
    module=GetModuleHandleW(nullptr);
    const Text path=argv[1];
    CHECK(!std::filesystem::exists(path));
    Study inspect(path);
    CHECK(!inspect.transient);
    const auto train=L"n:Zug:火车";
    const auto coffee=L"n:Kaffee:咖啡";
    const auto file=std::filesystem::path(path)/L"study.sqlite3";
    auto read=[&](const char* id,const char* field){
        if(!inspect.refresh())return -1;
        return inspect.engine.call({L"save"})["book"][id][field].number();
    };
    auto drain=[](TypingData& data){
        auto until=steady_clock::now()+seconds(15);
        while(!data.idle()&&steady_clock::now()<until)Sleep(5);
        return data.idle()&&!data.temporary()&&!data.missed();
    };
    TypingData a(path),b(path);
    a.data();b.data();
    CHECK(a.data().engine.call({L"quizForm",train,L"dem Zug"}).str()==L"dem Zug");
    CHECK(a.data().engine.call({L"quizForm",train,L"do not retain free text"}).str().empty());
    a.update({L"help",train,L"dem Zug"});
    CHECK(drain(a)&&read("n:Zug:火车","help")==1);
    CHECK(inspect.engine.call({L"review",train})["task"].str().find(L"词典形式")!=Text::npos);
    sqlite3* held=nullptr;
    CHECK(sqlite3_open16(file.c_str(),&held)==SQLITE_OK);
    CHECK(sqlite3_exec(held,"BEGIN IMMEDIATE",nullptr,nullptr,nullptr)==SQLITE_OK);
    const auto t=steady_clock::now();
    for(int i=0;i<10;i++)a.update({L"typed",L"Zug",L"Only a dummy prefix: Test ",L""});
    a.update({L"help",coffee,L"einen Kaffee"});
    a.update({L"undo",coffee});
    a.update({L"typed",L"Buch",L"x@",L""});
    const auto elapsed=duration<double,std::milli>(steady_clock::now()-t).count();
    Sleep(185);
    CHECK(!a.idle()&&read("n:Zug:火车","typed")==0);
    CHECK(sqlite3_exec(held,"ROLLBACK",nullptr,nullptr,nullptr)==SQLITE_OK);
    sqlite3_close(held);
    CHECK(drain(a)&&read("n:Zug:火车","typed")==10);
    CHECK(inspect.engine.call({L"list"})["items"]["length"].number()==1);
    printf("PASS 13 foreground requests returned in %.3f ms before a 185 ms writer lock was released. Readback: 10 recognized spellings, one undo.\n",elapsed);
    for(int i=0;i<32;i++){
        a.update({L"help",train,L"den Zug"});
        b.update({L"help",train,L"den Zug"});
    }
    CHECK(drain(a)&&drain(b)&&read("n:Zug:火车","help")==65);
    a.update({L"help",train,L"der Zug"});CHECK(drain(a));
    b.update({L"help",train,L"der Zug"});CHECK(drain(b));
    a.update({L"undo",train});
    CHECK(drain(a)&&read("n:Zug:火车","help")==67);
    {
        TypingData closing(path);
        closing.update({L"help",coffee,L"einen Kaffee"});
    }
    auto until=steady_clock::now()+seconds(5);
    while(read("n:Kaffee:咖啡","help")!=1&&steady_clock::now()<until)Sleep(18);
    CHECK(read("n:Kaffee:咖啡","help")==1);
    for(auto ext:{L"",L"-wal"}){
        std::ifstream stream(file.wstring()+ext,std::ios::binary);
        const std::string bytes((std::istreambuf_iterator<char>(stream)),{});
        CHECK(bytes.find("dummy prefix")==std::string::npos&&bytes.find("einen Kaffee")==std::string::npos);
    }
    puts("PASS serialized writers, concurrent handoff, stale undo, immediate client closure and vocabulary-only storage");
    for(int run=0;run<6;run++){
        auto fresh=path+L"-first-"+std::to_wstring(run);
        CHECK(!std::filesystem::exists(fresh));
        std::barrier start(3);
        bool ok1=false,ok2=false;
        auto writer=[&](const wchar_t* id,bool* ok){
            Study local(fresh,true,1000);start.arrive_and_wait();
            *ok=local.update({L"help",id})["dirty"].yes();
        };
        std::jthread first(writer,train,&ok1),second(writer,coffee,&ok2);
        start.arrive_and_wait();first.join();second.join();
        CHECK(ok1&&ok2);
        Study verify(fresh);
        CHECK(verify.engine.call({L"list"})["items"]["length"].number()==2);
    }
    puts("PASS simultaneous first-run database creation, 12/12 vocabulary additions");
    {
        TypingData overflow(path);overflow.data();
        CHECK(sqlite3_open16(file.c_str(),&held)==SQLITE_OK);
        CHECK(sqlite3_exec(held,"BEGIN IMMEDIATE",nullptr,nullptr,nullptr)==SQLITE_OK);
        const int before=read("n:Zug:火车","help");
        CHECK(overflow.update({L"help",train,L"dem Zug"}));
        unsigned accepted=1;
        for(int j=0;j<140;j++)accepted+=overflow.update({L"help",train,L"dem Zug"});
        CHECK(accepted<=129&&overflow.missed()&&!overflow.temporary());
        CHECK(!overflow.update({L"help",train,L"dem Zug"}));
        const auto start=steady_clock::now();
        overflow.finish();CHECK(!overflow.idle());
        CHECK(duration_cast<milliseconds>(steady_clock::now()-start).count()<650);
        CHECK(sqlite3_exec(held,"ROLLBACK",nullptr,nullptr,nullptr)==SQLITE_OK);
        sqlite3_close(held);
        auto end=steady_clock::now()+seconds(15);
        while(!overflow.idle()&&steady_clock::now()<end)Sleep(10);
        CHECK(overflow.idle()&&read("n:Zug:火车","help")==before+int(accepted));
    }
    puts("PASS saturation signals rejected updates and a bounded shutdown retains accepted records");
    const auto chunk=L"x:einen Termin vereinbaren:约定时间";
    CHECK(a.data().engine.call({L"quizForm",chunk,L"vereinbaren"}).str()==L"vereinbaren");
    CHECK(a.data().engine.call({L"quizForm",chunk,L"Do not retain a private draft"}).str().empty());
    CHECK(a.update({L"help",chunk,L"vereinbaren"})&&drain(a));
    CHECK(read("x:einen Termin vereinbaren:约定时间","help")==1);
    CHECK(inspect.engine.call({L"review",chunk})["prompt"].str().find(L"Wir möchten … vereinbaren.")!=Text::npos);
    CHECK(a.update({L"undo",chunk})&&drain(a)&&inspect.refresh());
    CHECK(inspect.engine.call({L"record",chunk}).json()=="null");
    puts("PASS phrase identity, different recall task after restart, asynchronous write and undo");
    SetEnvironmentVariableW(L"WORTSPUR_PRIVATE",L"1");
    for(int i=0;i<8;i++){
        TypingData test;test.warm();
        if(i%2==0)continue;
        auto deadline=steady_clock::now()+seconds(5);
        while(!test.ready()&&steady_clock::now()<deadline)Sleep(2);
        CHECK(test.ready()&&test.data().engine.at(L"Ich bestelle coffee",L"",0,false).at(0).text==L"einen Kaffee");
        CHECK(test.temporary()&&test.idle());
    }
    puts("PASS warm handoff, discarded activation, private profiles and cold data isolation");
}
