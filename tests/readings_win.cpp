// Enumerate the offline pack using the production reader, independent of any local installation.
#include "reader.hpp"
#include <chrono>
#include <cstdio>
#include <fstream>
using namespace wort;
#define REQUIRE(x) do{if(!(x)){std::fprintf(stderr,"Failed %s at %d\n",#x,__LINE__);return 2;}}while(false)
int wmain(){
    module=GetModuleHandleW(nullptr);
    SetEnvironmentVariableW(L"WORTSPUR_PRIVATE",L"1");
    REQUIRE(!dictionaryReady());
    Reader reader;
    const auto first=reader.find(L"Streichhölzern");
    REQUIRE(!first.empty()&&first[0].title()==L"das Streichholz"&&first[0].example.find(L"Streichhölzern")!=Text::npos);
    REQUIRE(first[0].inflection==L"第三格复数"&&reader.find(L"Bücher").at(0).inflection==L"复数");
    REQUIRE(reader.find(L"gefahren").at(0).head==L"fahren"&&reader.find(L"gefahren").at(0).inflection==L"第二分词");
    REQUIRE(reader.find(L"gefahren").at(0).example.find(L"gefahren")!=Text::npos);
    REQUIRE(reader.find(L"Bank",L"n:Bank:银行").at(0).hint==L"银行");
    REQUIRE(reader.find(L"Bank",L"n:Bank:长椅").at(0).hint==L"长椅");
    REQUIRE(reader.find(L"Bank").size()>=2&&reader.find(L"Zug").size()>=2);
    REQUIRE(reader.find(L"Zug",L"n:Bank:长椅").at(0).head==L"Zug");
    REQUIRE(reader.find(L"stellen",L"x:eine Frage stellen:提出问题").at(0).example==L"Darf ich Ihnen eine Frage stellen?");
    REQUIRE(reader.find(L"eine Frage stellen",L"x:eine Frage stellen:提出问题").at(0).hint==L"提出问题");
    REQUIRE(reader.find(L"eine Frage stellen",L"x:eine Pause machen:休息一下").empty());
    for(auto invalid:{L"https://invalid",L"123",L"--flag",L"two words",L"@notaword",L"zzXWortspurNoEntry",L""})
        REQUIRE(reader.find(invalid).empty());
    REQUIRE(Reader::match("WSG2","Hallo").empty());
    REQUIRE(Reader::match(std::string("WSG2\xff\xff\xff\xff",8),"Zug").empty());
    REQUIRE(Reader::match(std::string("WSG2\x01\0\0\0\xff\xff\xff\xff\0\0\0\0",16),"Zug").empty());
    std::ifstream f("build/reader.wsg",std::ios::binary);
    std::string b((std::istreambuf_iterator<char>(f)),{});
    auto u32=[&](size_t pos){uint32_t n{};memcpy(&n,b.data()+pos,4);return size_t(n);};
    REQUIRE(b.size()>16&&b.starts_with("WSG2"));
    auto total=u32(4);auto base=8+total*8;
    REQUIRE(total>400000&&base<b.size());
    size_t heads=0,forms=0,examples=0,alternate=0;
    std::string previous;
    for(size_t i=0;i<total;++i){
        auto keypos=base+u32(8+i*8),body=base+u32(12+i*8);
        REQUIRE(keypos<b.size()&&body<b.size());
        auto key=b.substr(keypos,b.find('\0',keypos)-keypos);
        auto lemma=b.substr(body,b.find('\t',body)-body);
        REQUIRE(key>previous&&key.size()<151&&lemma.size()<=126);previous=key;
        auto result=Reader::match(b,key);REQUIRE(!result.empty()&&result.size()<=3);
        auto target=utf16(lemma);
        REQUIRE(result[0].head==target&&!result[0].definition.empty());
        if(key==lemma){heads++;examples+=!result[0].example.empty();alternate+=result.size()>1;}
        else if(key.find(':')==key.npos){
            forms++;auto exact=Reader::match(b,lemma);
            REQUIRE(!exact.empty()&&exact[0].head==target&&exact[0].definition==result[0].definition);
        }
        if(i%197==0&&key.find(':')==key.npos)REQUIRE(reader.find(utf16(key)).at(0).head==target);
    }
    printf("PASS %zu-bit offline index keys=%zu heads=%zu withExample=%zu extraForms=%zu multiSense=%zu\n",sizeof(void*)*8,total,heads,examples,forms,alternate);
    using namespace std::chrono;
    std::array<double,2000> t{};
    const wchar_t* words[]={L"Festplatte",L"Bank",L"Schmetterling",L"Morgen",L"gefahren",L"Streichhölzern",L"Banken",L"Zug"};
    for(size_t i=0;i<t.size();++i){
        auto start=steady_clock::now();auto choices=reader.find(words[i%8]);
        t[i]=duration<double,std::milli>(steady_clock::now()-start).count();
        REQUIRE(!choices.empty());
    }
    std::sort(t.begin(),t.end());
    printf("PASS isolated word lookup and unpack p50=%.4f p95=%.4f p99=%.4f max=%.4f ms\n",t[1000],t[1900],t[1980],t.back());
}
