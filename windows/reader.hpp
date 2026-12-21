#pragma once
#include "dictionary.hpp"

namespace wort {
struct Reading {
    Text head,kind,hint,definition,example,translation,credit,inflection;
    Text title()const{
        return kind==L"der"||kind==L"die"||kind==L"das"||kind.starts_with(L"die ·")?
            kind.substr(0,3)+L" "+head+kind.substr(3):head+L" · "+kind;
    }
};
using Readings=std::vector<Reading>;

// The installer supplies immutable UTF-8 data next to each architecture.
// The module never executes dictionary content. All ranges are checked, even
// for a damaged copy. The mapping is opened only on lookup and is not pinned.
class Reader {
    using Bytes=std::string_view;
    Bytes bytes;
    static unsigned at(Bytes b,size_t p){
        if(p>b.size()||b.size()-p<4)throw 1;
        uint32_t v;memcpy(&v,b.data()+p,4);return v;
    }
    static Bytes field(Bytes data,size_t p,size_t limit){
        if(p>=data.size())throw 1;
        auto s=data.substr(p,limit+1);
        auto end=s.find('\0');if(end==Bytes::npos)throw 1;
        return s.substr(0,end);
    }
    bool open(){
        if(!bytes.empty())return true;
        wchar_t name[MAX_PATH]{};
        DWORD n=GetModuleFileNameW(module,name,MAX_PATH);
        if(!n||n>=MAX_PATH)return false;
        auto sep=wcsrchr(name,L'\\');if(!sep)return false;
        Text path(name,sep+1);path+=L"reader.wsg";
        AutoHandle file(CreateFileW(path.c_str(),GENERIC_READ,FILE_SHARE_READ|FILE_SHARE_DELETE,nullptr,OPEN_EXISTING,
                         FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_RANDOM_ACCESS,nullptr));
        LARGE_INTEGER size{};
        if(!file||!GetFileSizeEx(file.h,&size)||size.QuadPart<16||size.QuadPart>64000000)return false;
        AutoHandle map(CreateFileMappingW(file.h,nullptr,PAGE_READONLY,0,0,nullptr));
        if(!map)return false;
        auto p=(const char*)MapViewOfFile(map.h,FILE_MAP_READ,0,0,0);
        if(!p)return false;
        bytes=Bytes(p,size_t(size.QuadPart));return true;
    }
public:
    Reader()=default;
    Reader(const Reader&)=delete;
    ~Reader(){if(!bytes.empty())UnmapViewOfFile(bytes.data());}
    static Readings match(Bytes source,Bytes key){
        try{
            if(key.empty()||key.size()>150||!source.starts_with("WSG2"))return {};
            size_t lo=0,hi=at(source,4);
            if(hi>2000000||hi>(source.size()-8)/8)return {};
            auto heap=source.substr(8+hi*8);
            while(lo<hi){
                size_t i=(lo+hi)/2;
                const auto offset=at(source,8+i*8);
                auto word=field(heap,offset,150);
                if(word<key){lo=i+1;continue;}
                if(word>key){hi=i;continue;}
                const auto tag=utf16(std::string(field(heap,offset+word.size()+1,36)));
                if(tag.find_first_of(L"\r\n\t<>")!=Text::npos||tag.size()>12)return {};
                auto s=field(heap,at(source,12+i*8),3072);
                Readings out;
                while(!s.empty()){
                    const auto end=s.find('\n');
                    Bytes card=s.substr(0,end);
                    std::array<Text,7> parts;
                    for(size_t j=0;j<parts.size();++j){
                        auto split=card.find('\t');
                        if((split==Bytes::npos)!=(j+1==parts.size()))return {};
                        auto v=card.substr(0,split);
                        if(v.size()>550||v.find_first_of("\r<>")!=Bytes::npos)return {};
                        parts[j]=utf16(std::string(v));
                        if(!v.empty()&&parts[j].empty())return {};
                        if(split!=Bytes::npos)card.remove_prefix(split+1);
                    }
                    auto& [head,kind,zh,de,example,tr,origin]=parts;
                    if(!headword(head)||head.size()>42||kind.size()>24||zh.size()>42||de.empty()||de.size()>136||
                        example.size()>103||tr.size()>90||out.size()>=3||(!out.empty()&&out[0].head!=head)||
                        (origin!=L"ws"&&origin!=L"wiki"))return {};
                    out.push_back({head,kind,zh,de,example,tr,origin==L"wiki"?L"维基词典":L"Wortspur",tag});
                    if(end==Bytes::npos)break;
                    s.remove_prefix(end+1);
                }
                return out;
            }
        }catch(...){}
        return {};
    }
    Readings find(View word,View id={})noexcept{
        try{
            const bool phrase=id.starts_with(L"x:")&&word.size()<=48&&word.find(L' ')!=View::npos&&
                id.substr(2).starts_with(word)&&id.substr(2+word.size()).starts_with(L":");
            if((!phrase&&!headword(word))||!open())return {};
            if(!id.empty()){
                auto specific=match(bytes,utf8(id));
                if(!specific.empty()&&(specific[0].head==word||
                    (phrase&&specific[0].kind==L"搭配"&&specific[0].definition==word)))return specific;
            }
            if(phrase)return {};
            auto hit=match(bytes,utf8(word));
            if(!hit.empty())return hit;
            // Try initial-case variants after an exact match, with no fuzzy substitution.
            Text other(word);
            if(CharLowerBuffW(other.data(),1)&&other!=word)hit=match(bytes,utf8(other));
            if(hit.empty()&&CharUpperBuffW(other.data(),1)&&other!=word)hit=match(bytes,utf8(other));
            return hit;
        }catch(...){return {};}
    }
};
}
