#pragma once
#include "text_store.hpp"
// Dispatch messages only to cloaked controls created on the test's own thread.
inline void pump(DWORD delay){
    const auto end=GetTickCount64()+delay;
    do{
        MSG m{};
        while(PeekMessageW(&m,nullptr,0,0,PM_REMOVE)){TranslateMessage(&m);DispatchMessageW(&m);}
        if(GetTickCount64()>=end)return;
        MsgWaitForMultipleObjects(0,nullptr,FALSE,2,QS_ALLINPUT);
    }while(true);
}
inline HWND candidate(bool entry=false){
    HWND w=nullptr;
    EnumThreadWindows(GetCurrentThreadId(),[](HWND h,LPARAM out)->BOOL{
        wchar_t name[88]{}; GetClassNameW(h,name,88);
        if(IsWindowVisible(h)&&!wcscmp(name,L"Wortspur.Candidate.741c54a1"))*(HWND*)out=h;
        return TRUE;
    },(LPARAM)&w);
    if(!ownHiddenSurface(w))return nullptr;
    wchar_t title[80]{};GetWindowTextW(w,title,80);
    return (wcscmp(title,L"Wortspur · 德语输入")==0)==entry?w:nullptr;
}
inline bool tap(bool entry=false,int dx=25,int dy=21){
    HWND h=candidate(entry);
    if(!h)return false;
    RECT r{};GetClientRect(h,&r);
    int x=MulDiv(dx,GetDpiForWindow(h),96),y=MulDiv(dy,GetDpiForWindow(h),96);
    if(dx<0)x+=r.right;if(dy<0)y+=r.bottom;
    if(!PtInRect(&r,{x,y}))return false;
    SendMessageW(h,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(x,y));
    SendMessageW(h,WM_LBUTTONUP,0,MAKELPARAM(x,y));
    return true;
}
inline bool preview(){
    pump(340);
    // Allow delayed timer delivery under load without reissuing an input.
    for(int n=0;n<5&&!candidate();++n)pump(45);
    return candidate()!=nullptr;
}
inline bool openEntry(){pump(300);return tap(true,20,14)&&candidate();}
