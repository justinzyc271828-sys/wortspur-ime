#include "study.hpp"
#include <cstdio>
#include <cassert>
#include <chrono>
#include <algorithm>
using namespace wort;
using namespace std::chrono;
int main(){
    const auto start=steady_clock::now();
    Engine engine;
    const auto load=duration<double,std::milli>(steady_clock::now()-start).count();
    auto get=[&](View s){return engine.lookup({L"inspect",s,L""});};
    auto a=get(L"Ich fahre mit huoche");
    assert(!a.empty() && a.front().text==L"dem Zug");
    assert(get(L"Ich kaufe coffee")[0].text==L"einen Kaffee");
    assert(get(L"Wir sind in chezhan")[0].text==L"im Bahnhof");
    assert(get(L"Du 开车")[0].text==L"fährst");
    assert(get(L"Ich fahre mit 你")[0].text==L"dir");
    assert(get(L"info@train").empty());
    assert(get(L"Festplatte").empty());
    assert(engine.at(L"info@Festplatte",L"",10,true).empty());
    const auto extra=engine.at(L"Festplatte",L"",10,true);
    assert(extra.size()==1&&extra.front().text==L"Festplatte"&&extra.front().source==L"查词");
    assert(extra.front().id==L"r:Festplatte"&&extra.front().meaning==L"硬盘");
    assert(engine.at(L"mit yingpan",L"",0,true).front().text==L"der Festplatte");
    assert(engine.at(L"mit 平底锅",L"",0,true).front().text==L"der Pfanne");
    auto forms=engine.at(L"Festplatte",L"",10,true,L"r:Festplatte");
    assert(forms.size()>=9);
    puts("PASS offline supplemental lookup, protected input refusal, inflection and no automatic insertions");
    for(const auto& [from,to]:std::vector<std::pair<Text,Text>>{
          {L"mit dich",L"dir"}, {L"für mir",L"mich"}, {L"Ich helfe dich",L"dir"},
          {L"mit einen Freund",L"einem Freund"}, {L"Ich muss gehe",L"gehen"}}){
        const auto result=engine.lookup({L"inspect",from,L"",L"full"});
        assert(result.size()==1 && result[0].text==to && result[0].source==L"语法");
    }
    assert(engine.call({L"help",a[0].id})["dirty"].yes());
    assert(engine.call({L"review"})["prompt"].str().find(L"火车")!=Text::npos);
    assert(engine.call({L"answer",L"dem Zug"})["ok"].yes());
    assert(engine.call({L"list"})["items"]["length"].number()==1);
    assert(get(L"Ich kaufe cof").empty()); // Three-letter prefixes stay quiet until the cue is clearer.
    Study sample(Text{});
    sample.update({L"help",a[0].id,L"dem Zug"});
    Spelling typing;
    Text input(120,L'c');
    for(auto ch:Text(L"  Zug ")){
        input+=ch;typing.feed(sample,input,L"");
    }
    assert(sample.engine.call({L"list"})["items"].at(0)["typed"].number()==1);
    typing.feed(sample,L"www.Zug ",L"");
    assert(sample.engine.call({L"list"})["items"].at(0)["typed"].number()==1);
    std::vector<double> ms;
    for(int i=0;i<2000;i++){
        auto tick=steady_clock::now();
        auto v=get(i%2?L"Ich fahre mit huoche":L"Ich kaufe coffee");
        assert(!v.empty());
        ms.push_back(duration<double,std::milli>(steady_clock::now()-tick).count());
    }
    std::sort(ms.begin(),ms.end());
    printf("Wortspur %zu-bit - %d entries, %.2fms cold load, 2000 lookups median %.3fms p95 %.3fms p99 %.3fms\n",
           sizeof(void*)*8,engine.call({L"about"})["count"].number(),load,ms[1000],ms[1900],ms[1980]);
}
