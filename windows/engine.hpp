#pragma once
#include "core.h"
#include "reference.hpp"
#include <string>
#include <vector>
#include <stdexcept>
#include <utility>
#include <initializer_list>
#include <string_view>

namespace wort {
using Text=std::wstring;
using View=std::wstring_view;
struct Value {
    JSContext *ctx;
    JSValue v;
    Value(JSContext *c,JSValue val):ctx(c),v(val){}
    Value(const Value&)=delete;
    Value(Value&& other)noexcept:ctx(other.ctx),v(std::exchange(other.v,JS_UNDEFINED)){}
    ~Value(){JS_FreeValue(ctx,v);}
    Value operator[](const char *name) const {return {ctx,JS_GetPropertyStr(ctx,v,name)};}
    Value at(unsigned i)const{return {ctx,JS_GetPropertyUint32(ctx,v,i)};}
    int number()const{
        int32_t n=0;
        if(JS_IsNumber(v)) JS_ToInt32(ctx,&n,v);
        return n;
    }
    bool yes()const{return JS_IsBool(v) && JS_ToBool(ctx,v)==1;}
    Text str()const{
        if(!JS_IsString(v))return {};
        size_t n=0;
        const uint16_t *p=JS_ToCStringLenUTF16(ctx,&n,v);
        if(!p)return {};
        Text s(reinterpret_cast<const wchar_t*>(p),n);
        JS_FreeCStringUTF16(ctx,p);
        return s;
    }
    std::string json() const {
        Value serialized(ctx,JS_JSONStringify(ctx,v,JS_UNDEFINED,JS_UNDEFINED));
        const char* p=JS_ToCString(ctx,serialized.v);
        if(!p)return {};
        std::string s(p);
        JS_FreeCString(ctx,p);
        return s;
    }
};
struct Choice {
    Text id,text,query,label,tip,why,meaning,source,form;
    int back;
    bool delayed=false;
    Text head;
    bool space=false;
    // Only the visible label is abbreviated. Keep the verified edit and
    // learning identity independent of the preview.
    Text display()const{
        if(source==L"接写")return form;
        if(source!=L"语法"||form==text)return text;
        View old=query,next=text;
        while(!old.empty()&&!next.empty()&&old.back()==next.back()&&wcschr(L".!?, ",old.back())){
            old.remove_suffix(1);next.remove_suffix(1);if(next.empty())return form;
        }
        for(;;){
            auto left=old.find(L' ');
            if(left==View::npos||next.find(L' ')!=left||old.substr(0,left)!=next.substr(0,left))break;
            old.remove_prefix(left+1);next.remove_prefix(left+1);
        }
        for(;;){
            auto a=old.rfind(L' '),b=next.rfind(L' ');
            if(a==View::npos||b==View::npos||old.substr(a)!=next.substr(b))break;
            old=old.substr(0,a);next=next.substr(0,b);
        }
        return !old.empty()&&!next.empty()&&old.size()+next.size()<=24?Text(old)+L" → "+Text(next):form;
    }
};
class Engine {
    WCore core{};
public:
    Engine(){
        static_assert(sizeof(wchar_t)==2);
        if(!w_init(&core,"wortspurCommand")){
            w_destroy(&core);
            throw std::runtime_error("Dictionary unavailable");
        }
        Reference::install(core.ctx);
    }
    Engine(const Engine&)=delete;
    ~Engine(){w_destroy(&core);}
    Value call(std::initializer_list<View> args){
        WString a[6]={};
        int n=0;
        for(auto s:args){
            if(n>=6) throw std::invalid_argument("Too many arguments");
            a[n++]={reinterpret_cast<const uint16_t*>(s.empty()?L"":s.data()),s.size()};
        }
        auto result=w_call(&core,n,a);
        if(JS_IsException(result)){
            JS_FreeValue(core.ctx,JS_GetException(core.ctx));
            throw std::runtime_error("Wortspur command failed");
        }
        return {core.ctx,result};
    }
    std::vector<Choice> lookup(std::initializer_list<View> args){
        auto items=call(args)["items"];
        std::vector<Choice> list;
        for(int i=0;i<items["length"].number() && i<20;i++){
            auto r=items.at(i);
            list.push_back({r["id"].str(),r["text"].str(),r["query"].str(),r["label"].str(),
                r["tip"].str(),r["why"].str(),r["meaning"].str(),r["source"].str(),r["form"].str(),r["back"].number(),r["delayed"].yes(),r["head"].str(),r["space"].yes()});
        }
        return list;
    }
    std::vector<Choice> at(View left,View right,size_t selected,bool manual,View id={}){
        if(selected>72 || selected>left.size())return {};
        if(selected)return lookup({L"selection",left.substr(left.size()-selected),
                                    left.substr(0,left.size()-selected),right,id});
        return lookup({L"inspect",left,right,manual?L"full":L"auto",id});
    }
};
}
