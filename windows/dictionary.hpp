#pragma once
#include "study.hpp"
#include <shlwapi.h>

namespace wort {
// A dictionary request can only carry a single German lemma. Never forward
// a selection, an example, an argument switch or the contents of a field.
inline bool headword(View word){
    if(word.size()<2||word.size()>42||word.front()==L'-'||word.back()==L'-')return false;
    return std::all_of(word.begin(),word.end(),[](wchar_t c){
        return (c>=L'a'&&c<=L'z')||(c>=L'A'&&c<=L'Z')||(c&&wcschr(L"äöüÄÖÜẞßéÉ-",c));
    });
}
inline Text dictionaryBinding(){
    const auto folder=studyFolder();
    return folder.empty()?Text{}:folder+L"\\dictionary.ini";
}
inline bool dictionaryReady(){
    const auto file=dictionaryBinding();
    return !file.empty()&&GetFileAttributesW(file.c_str())!=INVALID_FILE_ATTRIBUTES&&!IsUserAnAdmin();
}
inline Text localBookSetting(const Text& file,LPCWSTR key){
    wchar_t buf[1024]{};
    DWORD n=GetPrivateProfileStringW(L"GoldenDict",key,L"",buf,1024,file.c_str());
    return n<1023?buf:Text{};
}
inline bool readerPath(const Text& exe){
    return exe.size()>=18&&exe[1]==L':'&&exe[2]==L'\\'&&exe.ends_with(L"\\goldendict.exe")&&
           exe.find(L"..")==Text::npos&&GetDriveTypeW(exe.substr(0,3).c_str())==DRIVE_FIXED;
}
struct LocalMatch {
    Text head;
    unsigned mask=0;
    Text labels()const{
        Text result;
        for(const auto& [bit,name]:{std::pair{1u,L"杜登"},{2u,L"德汉"},{4u,L"朗氏"}})
            if(mask&bit){if(!result.empty())result+=L" · ";result+=name;}
        return result;
    }
};
// Locally built headwords only. Treat every offset and string as untrusted data.
// A hit can never trigger a lookup without a second, explicit click.
inline LocalMatch matchEntry(View index,View word){
    if(index.size()<4||index[0]!=0x5357||index[1]!=0x3142||!headword(word))return {};
    auto number=[&](size_t i){return size_t(index[i])+(size_t(index[i+1])<<16);};
    const auto count=number(2);
    if(count>2000000||index.size()<4+2*count)return {};
    const auto heap=index.substr(4+2*count);
    size_t lo=0,hi=count;
    while(lo<hi){
        const auto mid=(lo+hi)/2,off=number(4+2*mid);
        if(off>=heap.size())return {};
        const auto bytes=heap.substr(off,87);
        auto end=bytes.find(L'\0');
        if(end==View::npos)return {};
        const auto entry=bytes.substr(0,end);
        const auto split=entry.find(L'\t');
        if(split==View::npos||split+2>end)return {};
        const int cmp=entry.substr(0,split).compare(word);
        if(cmp<0)lo=mid+1;
        else if(cmp>0)hi=mid;
        else {
            const auto code=entry[split+1];
            auto head=entry.substr(split+2);
            if(head.empty())head=word;
            if(code<L'1'||code>L'7'||!headword(head))return {};
            return {Text(head),unsigned(code-L'0')};
        }
    }
    return {};
}
inline LocalMatch localMatch(View word){
    if(!headword(word)||!dictionaryReady())return {};
    const auto path=studyFolder()+L"\\books-1.bin";
    AutoHandle file(CreateFileW(path.c_str(),GENERIC_READ,FILE_SHARE_READ|FILE_SHARE_DELETE,nullptr,OPEN_EXISTING,
                                FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_RANDOM_ACCESS,nullptr));
    LARGE_INTEGER bytes{};
    if(!file||!GetFileSizeEx(file.h,&bytes)||bytes.QuadPart<8||bytes.QuadPart>64000000||bytes.QuadPart%2)return {};
    AutoHandle mapping(CreateFileMappingW(file.h,nullptr,PAGE_READONLY,0,0,nullptr));
    if(!mapping)return {};
    const auto raw=static_cast<const wchar_t*>(MapViewOfFile(mapping.h,FILE_MAP_READ,0,0,0));
    if(!raw)return {};
    struct Unmap {const void* data;~Unmap(){UnmapViewOfFile(data);}} guard{raw};
    const View index(raw,size_t(bytes.QuadPart)/2);
    return matchEntry(index,word);
}
// A read-only, short-lived view of the optional local Hunspell headword file.
// It is never copied into the program or scanned during ordinary typing.
inline bool localHead(View word){
    if(!headword(word)||!dictionaryReady())return false;
    const auto exe=localBookSetting(dictionaryBinding(),L"Program");
    if(!readerPath(exe))return false;
    const auto path=exe.substr(0,exe.rfind(L'\\'))+L"\\morphology\\de_DE.dic";
    AutoHandle file(CreateFileW(path.c_str(),GENERIC_READ,FILE_SHARE_READ|FILE_SHARE_DELETE,nullptr,OPEN_EXISTING,
                                 FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
    LARGE_INTEGER size{};
    if(!file||!GetFileSizeEx(file.h,&size)||size.QuadPart<16||size.QuadPart>16*1024*1024)return false;
    std::string key="\n";
    for(auto c:word){if(c>255)return false;key+=(char)c;}
    AutoHandle mapping(CreateFileMappingW(file.h,nullptr,PAGE_READONLY,0,0,nullptr));
    if(!mapping)return false;
    auto view=(const char*)MapViewOfFile(mapping.h,FILE_MAP_READ,0,0,0);
    if(!view)return false;
    std::string_view source(view,(size_t)size.QuadPart);
    bool hit=false;size_t pos=0;
    while((pos=source.find(key,pos))!=source.npos){
        pos+=key.size();
        if(pos==source.size()||strchr("/\t\r\n",source[pos])){hit=true;break;}
    }
    UnmapViewOfFile(view);return hit;
}
}
