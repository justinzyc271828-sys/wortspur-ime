#pragma once
#include <windows.h>
#include <msctf.h>
#include <ctffunc.h>
#include <knownfolders.h>
#include <initguid.h>
#include <InputScope.h>
#include <wrl/client.h>
#include <shlobj.h>
#include <memory>
#include <string>
#include <utility>
#include <algorithm>
#include <array>
#include <vector>
namespace wort {
using Microsoft::WRL::ComPtr;
// The previous signed build can remain loaded until its hosts exit. Do not overwrite it.
inline constexpr CLSID serviceId={0x160c3ed3,0xd0b4,0x4ea2,{0x8a,0x71,0x08,0x73,0x61,0xd6,0xbc,0xd4}};
inline constexpr GUID profileId={0x0caa25eb,0xb1e0,0x46c0,{0xa4,0xd3,0x0f,0x0b,0xf9,0x19,0x2a,0x9e}};
inline constexpr wchar_t installName[]=L"Wortspur 0.4.0";
inline constexpr LANGID lang=MAKELANGID(LANG_GERMAN,SUBLANG_GERMAN);
inline constexpr wchar_t title[]=L"Wortspur · Deutsch 0.4.0";
inline constexpr wchar_t description[]=L"Wortspur German keyboard";
inline HINSTANCE module=nullptr;
inline constexpr wchar_t noInput[]=L"Wortspur.Exclude.4c7874ba";

struct AutoHandle {
    HANDLE h;
    AutoHandle(HANDLE h):h(h){}
    AutoHandle(const AutoHandle&)=delete;
    ~AutoHandle(){if(h && h!=INVALID_HANDLE_VALUE)CloseHandle(h);}
    explicit operator bool() const {return h && h!=INVALID_HANDLE_VALUE;}
};
inline bool equal(IUnknown *a,IUnknown *b){
    if(!a || !b)return false;
    if(a==b)return true;
    ComPtr<IUnknown> x,y;
    return SUCCEEDED(a->QueryInterface(IID_PPV_ARGS(&x)))&&SUCCEEDED(b->QueryInterface(IID_PPV_ARGS(&y)))&&x.Get()==y.Get();
}
}
