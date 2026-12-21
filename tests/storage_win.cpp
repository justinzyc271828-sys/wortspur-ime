// Two independent keyboard clients sharing only a fresh project-local test path.
#include "study.hpp"
#include <cstdio>
#include <fstream>
#include <filesystem>
using namespace wort;
#define CHECK(x) do{if(!(x)){fprintf(stderr,"FAILED line %d: %s\n",__LINE__,#x);return 1;}}while(false)
int wmain(int argc,wchar_t** argv){
    CHECK(argc==2);
    Text dir=argv[1];
    CHECK(GetFileAttributesW(dir.c_str())==INVALID_FILE_ATTRIBUTES);
    Study editor(dir),phone(dir);
    CHECK(!editor.transient && !phone.transient);
    const auto train=L"n:Zug:火车",coffee=L"n:Kaffee:咖啡";
    CHECK(editor.update({L"help",train,L"dem Zug"})["dirty"].yes());
    CHECK(phone.update({L"help",coffee,L"einen Kaffee"})["count"].number()==2);
    CHECK(editor.refresh());
    CHECK(editor.engine.call({L"review",train})["task"].str().find(L"词典形式")!=Text::npos);
    CHECK(editor.update({L"answer",L"der Zug",L"check"})["ok"].yes());
    CHECK(phone.refresh());
    auto list=phone.engine.call({L"list"})["items"];
    CHECK(list["length"].number()==2);
    CHECK(phone.engine.call({L"save"})["book"]["n:Zug:火车"]["hits"].number()==1);
    CHECK(phone.update({L"forget",coffee})["dirty"].yes());
    CHECK(editor.refresh()&&editor.engine.call({L"list"})["items"]["length"].number()==1);
    const auto file=std::filesystem::path(dir)/L"study.sqlite3";
    std::ifstream in(file,std::ios::binary);
    std::string raw((std::istreambuf_iterator<char>(in)),{});
    in.close();
    CHECK(raw.find("dem Zug")==std::string::npos && raw.find("der Zug")==std::string::npos);
    CHECK(phone.refresh() && phone.engine.call({L"save"})["book"]["n:Zug:火车"]["help"].number()==1);
    sqlite3 *hold=nullptr;
    CHECK(sqlite3_open16(file.c_str(),&hold)==SQLITE_OK);
    CHECK(editor.update({L"help",train})["dirty"].yes());
    CHECK(!editor.engine.call({L"review",train})["empty"].yes());
    CHECK(sqlite3_exec(hold,"BEGIN IMMEDIATE",nullptr,nullptr,nullptr)==SQLITE_OK);
    CHECK(editor.update({L"help",coffee})["busy"].yes());
    CHECK(editor.update({L"help",train})["busy"].yes());
    CHECK(editor.update({L"answer",L"den Zug",L"check"})["busy"].yes());
    CHECK(sqlite3_exec(hold,"ROLLBACK",nullptr,nullptr,nullptr)==SQLITE_OK);
    sqlite3_close(hold);
    CHECK(!editor.update({L"undo",train})["dirty"].yes());
    CHECK(editor.engine.call({L"save"})["book"]["n:Zug:火车"]["help"].number()==2);
    CHECK(editor.update({L"answer",L"den Zug",L"check"})["dirty"].yes());
    CHECK(editor.update({L"answer",L"den Zug",L"check"})["stale"].yes());
    auto sequence=[&](std::initializer_list<View> chunks){
        Spelling observed;
        for(auto s:chunks)observed.feed(editor,s,L"");
        return editor.engine.call({L"save"})["book"]["n:Zug:火车"]["typed"].number();
    };
    CHECK(sequence({L"Ich nehme den Zug",L"Ich nehme den Zug "})==0);
    CHECK(sequence({L"Ich nehme den Z",L"Ich nehme den Zu",L"Ich nehme den Zug",L"Ich nehme den Zug "})==1);
    puts("PASS busy undo isolation, retained quiz, once-only retry and incremental spelling versus paste");
    {
        Study temporary(Text{});
        const auto id=L"x:eine Frage stellen:提出问题";
        CHECK(temporary.update({L"help",id,L"stellen"})["dirty"].yes());
        auto fill=[&](size_t start){
            Spelling typed;
            const Text line=L"Darf ich eine Frage stellen?";
            for(auto i=start;i<=line.size();i++)typed.feed(temporary,View(line).substr(0,i),L"");
            return temporary.engine.call({L"record",id}).at(1)["typed"].number();
        };
        CHECK(fill(27)==0&&fill(20)==0);
        CHECK(fill(1)==1);
        CHECK(temporary.engine.call({L"record",id}).at(1)["hits"].number()==0);
        puts("PASS typed phrase credit excludes pasted stems and is separate from recall");
    }
    CHECK(editor.update({L"help",coffee})["dirty"].yes() && !editor.transient);
    CHECK(phone.refresh()&&phone.engine.call({L"list"})["items"]["length"].number()==2);
    for(auto name:{L"study.json",L"study.sqlite3"}){
        auto bad=std::filesystem::path(dir)/name;
        auto fork=std::filesystem::path(dir)/(Text(L"bad-")+name);
        CHECK(std::filesystem::create_directory(fork));
        bad=fork/name;
        std::ofstream(bad,std::ios::binary)<<"{truncated";
        Study damaged(fork.wstring());
        CHECK(damaged.transient && damaged.update({L"help",coffee})["busy"].yes());
        std::ifstream again(bad,std::ios::binary);again>>raw;
        CHECK(raw=="{truncated");
    }
    puts("PASS long writer conflict, same client recovery, malformed original JSON and SQLite preservation");
    puts("PASS file handoff, entry merge, durable replay, isolated answers and preservation on damage");
}
