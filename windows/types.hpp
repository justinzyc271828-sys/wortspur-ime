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
inline constexpr CLSID serviceId={0x741c54a1,0x21af,0x4ef7,{0x96,0x60,0x52,0x80,0x77,0xd4,0xd9,0xfa}};
inline constexpr GUID profileId={0x877ee239,0x136a,0x497f,{0xa6,0x51,0xa4,0x2b,0xb8,0xe7,0xec,0x60}};
inline constexpr wchar_t installName[]=L"Wortspur 0.4.1";
inline constexpr LANGID lang=MAKELANGID(LANG_GERMAN,SUBLANG_GERMAN);
inline constexpr wchar_t title[]=L"Wortspur · Deutsch 0.4.1";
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
