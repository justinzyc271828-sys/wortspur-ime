#pragma once
#include "types.hpp"
#include <cstdio>
#include <cassert>
#include <atomic>
using namespace wort;
using S=std::wstring;
#include <dwmapi.h>
#pragma comment(lib,"dwmapi.lib")
// The harness owns all of these windows. It never calls SetForegroundWindow, sends a
// physical key, or accepts any text from outside this process.
inline bool ownHiddenSurface(HWND hwnd){
    DWORD pid=0,cloak=0;
    return hwnd && GetWindowThreadProcessId(hwnd,&pid)==GetCurrentThreadId() && pid==GetCurrentProcessId() &&
        SUCCEEDED(DwmGetWindowAttribute(hwnd,DWMWA_CLOAKED,&cloak,sizeof cloak)) && cloak &&
        GetForegroundWindow()!=hwnd;
}
inline HWND testSurface(LPCWSTR cls){
    HWND w=CreateWindowExW(WS_EX_NOACTIVATE|WS_EX_TOOLWINDOW,cls,L"Local control",WS_POPUP,0,0,720,480,nullptr,nullptr,GetModuleHandleW(nullptr),nullptr);
    BOOL on=TRUE;
    if(!w || FAILED(DwmSetWindowAttribute(w,DWMWA_CLOAK,&on,sizeof on)) || !ownHiddenSurface(w))return nullptr;
    SetWindowPos(w,HWND_BOTTOM,0,0,720,480,SWP_NOACTIVATE|SWP_SHOWWINDOW);
    return ownHiddenSurface(w)?w:nullptr;
}
inline bool inactiveDesktop(){
    return GetEnvironmentVariableW(L"WORTSPUR_TEST_DESKTOP",nullptr,0)!=0;
}
inline bool isolatedFixture(bool customStore=false){
    // Optional deterministic fixture. Only the test process owns or uses
    // this desktop. It never switches the session or receives physical input.
    if(customStore&&inactiveDesktop()){
        auto name=L"WortspurTest"+std::to_wstring(GetCurrentProcessId());
        auto desk=CreateDesktopW(name.c_str(),nullptr,nullptr,0,
            DESKTOP_CREATEWINDOW|DESKTOP_CREATEMENU|DESKTOP_READOBJECTS|DESKTOP_WRITEOBJECTS,nullptr);
        if(!desk||!SetThreadDesktop(desk))return false;
    }
    HWND w=testSurface(L"STATIC");
    return w && DestroyWindow(w);
}

struct Store final : ITextStoreACP,ITfInputScope {
    std::atomic<long> refs=1;
    S text;
    LONG a=0,b=0;
    DWORD mode=0;
    int reads=0,writes=0,scroll=0,xOffset=0,geometry=0;
    DWORD layoutDelay=0;
    int blockedReads=0;
    bool reject=false,readonly=false,attr=false,layout=true,busy=false,transient=false,unscoped=false;
    InputScope scope=IS_TEXT;
    HWND wnd=nullptr;
    explicit Store(bool chat=false):transient(chat),unscoped(chat){
        layout=!chat;
        wnd=testSurface(chat?L"STATIC":L"EDIT");
    }
    ComPtr<ITextStoreACPSink> sink;
    ~Store(){if(wnd)DestroyWindow(wnd);}
    STDMETHODIMP QueryInterface(REFIID iid,void** out)override{
        *out=nullptr;
        if(iid==IID_IUnknown||iid==__uuidof(ITextStoreACP))*out=static_cast<ITextStoreACP*>(this);
        if(iid==__uuidof(ITfInputScope))*out=static_cast<ITfInputScope*>(this);
        if(!*out)return E_NOINTERFACE;
        AddRef();return S_OK;
    }
    STDMETHODIMP_(ULONG) AddRef()override{return ++refs;}
    STDMETHODIMP_(ULONG) Release()override{auto n=--refs;if(!n)delete this;return n;}
    STDMETHODIMP GetInputScopes(InputScope** s,UINT* n)override{
        *s=(InputScope*)CoTaskMemAlloc(sizeof(InputScope));if(!*s)return E_OUTOFMEMORY;
        **s=scope;*n=1;return S_OK;
    }
    STDMETHODIMP GetPhrase(BSTR**,UINT*)override{return E_NOTIMPL;}
    STDMETHODIMP GetRegularExpression(BSTR*)override{return E_NOTIMPL;}
    STDMETHODIMP GetSRGS(BSTR*)override{return E_NOTIMPL;}
    STDMETHODIMP GetXML(BSTR*)override{return E_NOTIMPL;}
    STDMETHODIMP AdviseSink(REFIID iid,IUnknown* src,DWORD)override{
        if(iid!=__uuidof(ITextStoreACPSink))return E_INVALIDARG;
        return src->QueryInterface(IID_PPV_ARGS(sink.ReleaseAndGetAddressOf()));
    }
    STDMETHODIMP UnadviseSink(IUnknown*)override{sink.Reset();return S_OK;}
    STDMETHODIMP RequestLock(DWORD flags,HRESULT* res)override{
        if(!sink)return E_UNEXPECTED;
        if(mode || busy){*res=TS_E_SYNCHRONOUS;return S_OK;}
        mode=flags;
        *res=sink->OnLockGranted(flags);
        mode=0;
        return S_OK;
    }
    STDMETHODIMP GetStatus(TS_STATUS* status)override{
        status->dwDynamicFlags=readonly?TS_SD_READONLY:0;
        status->dwStaticFlags=TS_SS_NOHIDDENTEXT|(transient?TS_SS_TRANSITORY:0);
        return S_OK;
    }
    STDMETHODIMP QueryInsert(LONG start,LONG end,ULONG,LONG* first,LONG* last)override{
        *first=start;*last=end;return S_OK;
    }
    STDMETHODIMP GetSelection(ULONG i,ULONG n,TS_SELECTION_ACP *p,ULONG *fetched)override{
        *fetched=0;
        if(!mode)return TS_E_NOLOCK;
        if((i==0||i==TS_DEFAULT_SELECTION)&&n){
            *p={a,b,{TS_AE_END,FALSE}};*fetched=1;
        }
        return S_OK;
    }
    STDMETHODIMP SetSelection(ULONG n,const TS_SELECTION_ACP* p)override{
        if((mode&TS_LF_READWRITE)!=TS_LF_READWRITE)return TS_E_NOLOCK;
        if(!n || p->acpStart<0 || p->acpEnd>(LONG)text.size())return TS_E_INVALIDPOS;
        a=p->acpStart;b=p->acpEnd;return S_OK;
    }
    STDMETHODIMP GetText(LONG start,LONG end,WCHAR* out,ULONG size,ULONG* got,
                          TS_RUNINFO *runs,ULONG nRuns,ULONG *count,LONG *next)override{
        if(!mode)return TS_E_NOLOCK;
        if(end<0)end=(LONG)text.size();
        if(start<0 || start>end || end>(LONG)text.size())return TS_E_INVALIDPOS;
        if(size)reads++;
        // Windows can request a readback inside InsertTextAtSelection. No host text
        // is provided by this transient fixture, including during the write itself.
        if(size && transient && unscoped){
            if(got)*got=0;if(count)*count=0;if(next)*next=start;
            blockedReads++;return E_ACCESSDENIED;
        }
        LONG n=end-start;
        if(size)n=(std::min)(n,(LONG)size);
        if(size && n)memcpy(out,text.data()+start,sizeof(wchar_t)*n);
        if(got)*got=size?n:0;
        if(count)*count=nRuns&&n?1:0;
        if(nRuns&&n)runs[0]={(ULONG)n,TS_RT_PLAIN};
        if(next)*next=start+n;
        return S_OK;
    }
    STDMETHODIMP SetText(DWORD,LONG start,LONG end,const WCHAR* s,ULONG n,TS_TEXTCHANGE* change)override{
        if(reject||readonly)return TS_E_READONLY;
        if((mode&TS_LF_READWRITE)!=TS_LF_READWRITE)return TS_E_NOLOCK;
        if(start<0 || end<start || end>(LONG)text.size())return TS_E_INVALIDPOS;
        text.replace(start,end-start,s,n);writes++;
        a=b=start+(LONG)n;*change={start,end,b};return S_OK;
    }
    STDMETHODIMP InsertTextAtSelection(DWORD flags,const WCHAR* s,ULONG n,LONG* start,LONG* end,TS_TEXTCHANGE *change)override{
        if(start)*start=a;
        if(end)*end=(flags&TS_IAS_QUERYONLY)?b:a+(LONG)n;
        return flags&TS_IAS_QUERYONLY?S_OK:SetText(0,a,b,s,n,change);
    }
    STDMETHODIMP GetFormattedText(LONG,LONG,IDataObject**)override{return E_NOTIMPL;}
    STDMETHODIMP GetEmbedded(LONG,REFGUID,REFIID,IUnknown**)override{return TS_E_NOOBJECT;}
    STDMETHODIMP QueryInsertEmbedded(const GUID*,const FORMATETC*,BOOL* ok)override{*ok=FALSE;return S_OK;}
    STDMETHODIMP InsertEmbedded(DWORD,LONG,LONG,IDataObject*,TS_TEXTCHANGE*)override{return E_NOTIMPL;}
    STDMETHODIMP InsertEmbeddedAtSelection(DWORD,IDataObject*,LONG*,LONG*,TS_TEXTCHANGE*)override{return E_NOTIMPL;}
    STDMETHODIMP RequestSupportedAttrs(DWORD,ULONG n,const TS_ATTRID* attrs)override{
        attr=n==0;
        for(ULONG i=0;i<n;i++)if(attrs[i]==GUID_PROP_INPUTSCOPE)attr=true;
        return S_OK;
    }
    STDMETHODIMP RequestAttrsAtPosition(LONG,ULONG n,const TS_ATTRID* a,DWORD flags)override{
        return RequestSupportedAttrs(flags,n,a);
    }
    STDMETHODIMP RequestAttrsTransitioningAtPosition(LONG,ULONG,const TS_ATTRID*,DWORD)override{attr=false;return S_OK;}
    STDMETHODIMP FindNextAttrTransition(LONG,LONG halt,ULONG,const TS_ATTRID*,DWORD,LONG *n,BOOL *found,LONG *off)override{
        *found=FALSE;*n=halt;if(off)*off=0;return S_OK;
    }
    STDMETHODIMP RetrieveRequestedAttrs(ULONG n,TS_ATTRVAL* p,ULONG* got)override{
        *got=0;
        if(n&&attr&&!unscoped){
            attr=false;*got=1;p[0].idAttr=GUID_PROP_INPUTSCOPE;p[0].dwOverlapId=0;
            p[0].varValue.vt=VT_UNKNOWN;p[0].varValue.punkVal=static_cast<ITfInputScope*>(this);AddRef();
        }
        return S_OK;
    }
    STDMETHODIMP GetEndACP(LONG* end)override{*end=(LONG)text.size();return S_OK;}
    STDMETHODIMP GetActiveView(TsViewCookie* v)override{*v=1;return S_OK;}
    STDMETHODIMP GetACPFromPoint(TsViewCookie,const POINT*,DWORD,LONG *pos)override{*pos=b;return S_OK;}
    STDMETHODIMP GetTextExt(TsViewCookie,LONG start,LONG end,RECT* r,BOOL* clipped)override{
        ++geometry;
        if(layoutDelay)Sleep(layoutDelay);
        if(!layout){*r={};*clipped=TRUE;return S_OK;}
        *r={xOffset+50+start*7,200+scroll,xOffset+51+end*7,222+scroll};*clipped=FALSE;return S_OK;
    }
    STDMETHODIMP GetScreenExt(TsViewCookie,RECT* r)override{*r={0,0,1024,768};return S_OK;}
    STDMETHODIMP GetWnd(TsViewCookie,HWND* w)override{*w=wnd;return S_OK;}
};
