#pragma once
#include "dictionary.hpp"
#include <xmllite.h>
#include <wincrypt.h>
#pragma comment(lib,"xmllite.lib")
#pragma comment(lib,"crypt32.lib")

namespace wort {
// GoldenDict-ng v26.5.5 supports local popup groups. Recheck the exact
// program and dictionary IDs rather than falling back to an online group.
struct LocalBooks {
    Text binding;
    static bool localGroup(const Text& config,const Text& expected){
        ComPtr<IStream> file;ComPtr<IXmlReader> reader;
        if(FAILED(SHCreateStreamOnFileEx(config.c_str(),STGM_READ|STGM_SHARE_DENY_WRITE,0,FALSE,nullptr,&file))||
           FAILED(CreateXmlReader(__uuidof(IXmlReader),reinterpret_cast<void**>(reader.GetAddressOf()),nullptr))||
           FAILED(reader->SetProperty(XmlReaderProperty_DtdProcessing,DtdProcessing_Prohibit))||
           FAILED(reader->SetInput(file.Get())))return false;
        bool group=false,reading=false,inGroups=false;
        int found=0,entries=0;Text members;
        XmlNodeType kind{};HRESULT hr{};
        while((hr=reader->Read(&kind))==S_OK){
            UINT depth=0;if(FAILED(reader->GetDepth(&depth)))return false;
            LPCWSTR value=nullptr;
            if(reading&&kind!=XmlNodeType_Text)return false;
            if(group&&kind==XmlNodeType_CDATA)return false;
            if(kind==XmlNodeType_Text&&reading){
                if(FAILED(reader->GetValue(&value,nullptr))||!value||wcslen(value)!=32)return false;
                if(!members.empty())members+=L',';
                members+=value;reading=false;continue;
            }
            if(kind!=XmlNodeType_Element&&kind!=XmlNodeType_EndElement)continue;
            if(FAILED(reader->GetLocalName(&value,nullptr))||!value)return false;
            const View name=value;
            if(depth==1)inGroups=kind==XmlNodeType_Element&&name==L"groups";
            if(!inGroups)continue;
            if(depth==2&&name==L"group"){
                group=kind==XmlNodeType_Element&&reader->MoveToAttributeByName(L"name",nullptr)==S_OK&&
                      reader->GetValue(&value,nullptr)==S_OK&&View(value)==L"Wortspur";
                if(group)found++;
                if(kind==XmlNodeType_Element)reader->MoveToElement();
            }
            if(group&&name==L"dictionary"&&kind==XmlNodeType_Element){
                if(depth!=3||reader->IsEmptyElement()||++entries>3)return false;
                reading=true;
            }
        }
        return hr==S_FALSE&&found==1&&entries==3&&members==expected&&expected.size()==98;
    }
    static bool matches(HANDLE app,const Text& digest){
        LARGE_INTEGER bytes{};
        if(!GetFileSizeEx(app,&bytes)||bytes.QuadPart<=0||bytes.QuadPart>64*1024*1024)return false;
        std::vector<BYTE> raw((size_t)bytes.QuadPart);DWORD n=0;
        if(!ReadFile(app,raw.data(),(DWORD)raw.size(),&n,nullptr)||n!=raw.size())return false;
        BYTE sum[32]{};DWORD length=sizeof sum;
        if(!CryptHashCertificate2(L"SHA256",0,nullptr,raw.data(),n,sum,&length)||length!=32)return false;
        Text hex;constexpr wchar_t digits[]=L"0123456789ABCDEF";
        for(auto byte:sum){hex+=digits[byte>>4];hex+=digits[byte&15];}
        return hex==digest;
    }
    bool verify()const{
        if(binding.empty()||IsUserAnAdmin())return false;
        const Text exe=localBookSetting(binding,L"Program");
        if(!readerPath(exe))return false;
        AutoHandle file(CreateFileW(exe.c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,
                                   FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_SEQUENTIAL_SCAN,nullptr));
        if(!file||!matches(file.h,localBookSetting(binding,L"Digest")))return false;
        PWSTR profile=nullptr;
        if(FAILED(SHGetKnownFolderPath(FOLDERID_RoamingAppData,0,nullptr,&profile)))return false;
        Text config=Text(profile)+L"\\GoldenDict\\config";CoTaskMemFree(profile);
        return localGroup(config,localBookSetting(binding,L"Members"));
    }
};
}
