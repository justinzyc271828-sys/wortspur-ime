#pragma once
#include "types.hpp"
#include "core.h"
#include <string_view>

namespace wort {
// The signed resource is data only. Search its sorted UTF-8 keys in place.
// No dictionary files, network requests, script evaluation or startup crawl.
class Reference {
    using Bytes=std::string_view;
    Bytes index,heap;
    static uint32_t integer(Bytes b,size_t offset){
        if(offset>b.size()||b.size()-offset<4)throw 1;
        uint32_t n;memcpy(&n,b.data()+offset,4);return n;
    }
    Bytes stringAt(size_t i)const{
        const auto end=heap.find('\0',i);
        if(end==Bytes::npos)throw 1;
        return heap.substr(i,end-i);
    }
    Bytes find(Bytes key)const{
        size_t lo=0,hi=index.size()/4;
        while(lo<hi){
            const auto mid=(lo+hi)/2;
            const size_t i=integer(index,mid*4);
            const auto word=stringAt(i);
            if(word==key)return heap.substr(i+word.size()+1);
            if(word<key)lo=mid+1;else hi=mid;
        }
        return {};
    }
    Reference(){
        const auto file=FindResourceW(module,MAKEINTRESOURCEW(131),RT_RCDATA);
        if(!file)return;
        auto raw=static_cast<const char*>(LockResource(LoadResource(module,file)));
        if(!raw)return;
        const Bytes bytes(raw,SizeofResource(module,file));
        const auto n=integer(bytes,0);
        if(n>100000||n>(bytes.size()-4)/4)throw 1;
        index=bytes.substr(4,4*n);heap=bytes.substr(4+4*n);
    }
    JSValue rows(JSContext* ctx,Bytes key)const{
        Bytes found=find(key);
        const unsigned n=found.empty()?0u:(unsigned char)found[0];
        if(n>6||(n&&found.size()<1u+4u*n))throw 1;
        auto result=JS_NewArray(ctx);
        if(JS_IsException(result))return result;
        for(unsigned i=0;i<n;i++){
            Bytes row;
            try{row=stringAt(integer(found,1+4*i));}catch(...){JS_FreeValue(ctx,result);throw;}
            const auto item=JS_ParseJSON(ctx,row.data(),row.size(),"reference");
            if(JS_IsException(item)||JS_SetPropertyUint32(ctx,result,i,item)<0){
                JS_FreeValue(ctx,result);return JS_EXCEPTION;
            }
        }
        return result;
    }
    static JSValue lookup(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){
        if(argc!=1||!JS_IsString(argv[0]))return JS_UNDEFINED;
        size_t n=0;const char* key=JS_ToCStringLen(ctx,&n,argv[0]);
        if(!key)return JS_EXCEPTION;
        JSValue out=JS_UNDEFINED;
        try{
            static const Reference table;
            if(n>0&&n<144)out=table.rows(ctx,Bytes(key,n));
        }catch(...){}
        JS_FreeCString(ctx,key);return out;
    }
public:
    static void install(JSContext* ctx){
        if(!FindResourceW(module,MAKEINTRESOURCEW(131),RT_RCDATA))return;
        JSValue g=JS_GetGlobalObject(ctx);
        JS_SetPropertyStr(ctx,g,"wortspurReference",JS_NewCFunction(ctx,lookup,"wortspurReference",1));
        JS_FreeValue(ctx,g);
    }
};
}
