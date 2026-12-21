#include "core.h"
#include <cassert>
#include <chrono>
#include <fstream>
#include <string>
#include <vector>
#include <algorithm>
#include <cstdio>

using namespace std::chrono;
std::string read(const char *path){
    std::ifstream file(path,std::ios::binary);
    return std::string((std::istreambuf_iterator<char>(file)),{});
}
int main(){
    const auto program=read("build/native.js");
    const auto asset=read("data/reference.json");
    assert(!program.empty()&&!asset.empty());
    std::vector<double> init,setup;
    for(int run=0;run<5;run++){
        auto start=steady_clock::now();
        JSRuntime* r=JS_NewRuntime();JS_SetMemoryLimit(r,32u<<20);JS_SetMaxStackSize(r,384u<<10);
        JSContext* c=JS_NewContext(r);
        auto evaluated=JS_Eval(c,program.data(),program.size(),"wortspur.js",JS_EVAL_TYPE_GLOBAL);
        assert(!JS_IsException(evaluated));JS_FreeValue(c,evaluated);
        auto object=JS_GetGlobalObject(c),host=JS_GetPropertyStr(c,object,"wortspurHost");
        JS_FreeValue(c,object);
        init.push_back(duration<double,std::milli>(steady_clock::now()-start).count());
        auto memory=[&](){
            JS_RunGC(r);JSMemoryUsage usage{};JS_ComputeMemoryUsage(r,&usage);return usage.memory_used_size;
        };
        auto call=[&](std::initializer_list<const char*> inputs){
            JSValue args[6];int count=0;
            for(auto s:inputs)args[count++]=JS_NewString(c,s);
            auto v=JS_Call(c,host,JS_UNDEFINED,count,args);
            for(int i=0;i<count;i++)JS_FreeValue(c,args[i]);
            assert(!JS_IsException(v));
            const char* p=JS_ToCString(c,v);assert(p);
            std::string result(p);JS_FreeCString(c,p);JS_FreeValue(c,v);return result;
        };
        auto baseline=memory();
        start=steady_clock::now();
        auto stats=call({"nouns",asset.c_str()});
        setup.push_back(duration<double,std::milli>(steady_clock::now()-start).count());
        assert(stats.find("6085")!=std::string::npos);
        auto after=memory();
        assert(call({"selection","Festplatte"}).find("硬盘")!=std::string::npos);
        assert(call({"selection","【mit dich】、"}).find("【mit dir】、")!=std::string::npos);
        assert(call({"suggest","yingpan","mit ","explicit"}).find("der Festplatte")!=std::string::npos);
        for(int i=0;i<100;i++){
            assert(call({"selection","Ich helfe dich!"}).find("Ich helfe dir!")!=std::string::npos);
            assert(call({"selection","mit dich"}).find("mit dir")!=std::string::npos);
        }
        printf("run=%d JS init=%.1f reference=%.1f ms before=%lld after=%lld delta=%lld after 200 edits=%lld\n",
          run+1,init.back(),setup.back(),(long long)baseline,(long long)after,(long long)(after-baseline),(long long)memory());
        JS_FreeValue(c,host);JS_FreeContext(c);JS_FreeRuntime(r);
    }
    std::sort(setup.begin(),setup.end());
    printf("PASS QuickJS host resource and selection. Median reference load %.2f ms\n",setup[2]);
}
