#pragma once
#include "types.hpp"
namespace wort {
inline std::wstring guid(REFGUID id){
    wchar_t value[40]{};
    StringFromGUID2(id,value,40);
    return value;
}
inline HRESULT profiles(ITfInputProcessorProfileMgr** p){
    return CoCreateInstance(CLSID_TF_InputProcessorProfiles,nullptr,CLSCTX_INPROC_SERVER,IID_PPV_ARGS(p));
}
inline HRESULT state(TF_INPUTPROCESSORPROFILE& p){
    ComPtr<ITfInputProcessorProfileMgr> mgr;
    auto hr=profiles(&mgr);
    if(FAILED(hr))return hr;
    hr=mgr->GetProfile(TF_PROFILETYPE_INPUTPROCESSOR,lang,serviceId,profileId,nullptr,&p);
    if(hr==S_OK && p.clsid==serviceId && p.guidProfile==profileId && p.langid==lang)return S_OK;
    // GetProfile can return E_FAIL for both unknown and absent. Only a complete enumeration proves absence.
    ComPtr<IEnumTfInputProcessorProfiles> all;
    hr=mgr->EnumProfiles(lang,&all);
    if(FAILED(hr)||!all)return FAILED(hr)?hr:E_UNEXPECTED;
    for(;;){
        ULONG fetched=0;
        TF_INPUTPROCESSORPROFILE item{};
        hr=all->Next(1,&item,&fetched);
        if(hr==S_FALSE && !fetched){p={};return S_FALSE;}
        if(hr!=S_OK || fetched!=1)return FAILED(hr)?hr:E_UNEXPECTED;
        if(item.clsid==serviceId && item.guidProfile==profileId && item.langid==lang){p=item;return S_OK;}
    }
}
inline bool setUserProfile(bool enable){
    using Fn=BOOL(WINAPI*)(LPCWSTR,DWORD);
    auto h=LoadLibraryExW(L"input.dll",nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32);
    if(!h)return false;
    auto fn=reinterpret_cast<Fn>(GetProcAddress(h,"InstallLayoutOrTip"));
    const auto desc=L"0x0407:"+guid(serviceId)+guid(profileId);
    const bool done=fn&&fn(desc.c_str(),enable?0:1);
    FreeLibrary(h);
    TF_INPUTPROCESSORPROFILE current{};
    return done && state(current)==S_OK && (!!(current.dwFlags&TF_IPP_FLAG_ENABLED)==enable);
}
}
