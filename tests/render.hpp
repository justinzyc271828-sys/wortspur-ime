#pragma once
#include "types.hpp"
#include <cstdio>
// Print only a fixture window owned by this test process. Never capture any part of the desktop.
inline bool printFixture(HWND w,const wchar_t* destination,bool children=false) {
    DWORD pid=0;
    if(!w || !GetWindowThreadProcessId(w,&pid) || pid!=GetCurrentProcessId())return false;
    RECT rc{};
    if(!GetClientRect(w,&rc) || rc.right<=0 || rc.bottom<=0)return false;
    BITMAPINFO info{};
    auto& h=info.bmiHeader;
    h.biSize=sizeof h;h.biWidth=rc.right;h.biHeight=-rc.bottom;h.biPlanes=1;h.biBitCount=32;
    h.biSizeImage=rc.right*rc.bottom*4;
    BITMAPFILEHEADER header{};
    header.bfType=0x4d42;header.bfOffBits=sizeof(header)+sizeof(h);header.bfSize=header.bfOffBits+h.biSizeImage;
    HDC dc=CreateCompatibleDC(nullptr);
    void* data=nullptr;
    auto image=CreateDIBSection(dc,&info,DIB_RGB_COLORS,&data,nullptr,0);
    if(!image){DeleteDC(dc);return false;}
    auto old=SelectObject(dc,image);
    FillRect(dc,&rc,(HBRUSH)GetStockObject(WHITE_BRUSH));
    if(children){
        if(!PrintWindow(w,dc,PW_CLIENTONLY))return false;
    }else SendMessageW(w,WM_PRINTCLIENT,(WPARAM)dc,PRF_CLIENT|PRF_ERASEBKGND);
    GdiFlush();
    FILE *file=nullptr;
    _wfopen_s(&file,destination,L"wb");
    if(file){fwrite(&header,sizeof header,1,file);fwrite(&h,sizeof h,1,file);fwrite(data,h.biSizeImage,1,file);fclose(file);}
    SelectObject(dc,old);DeleteObject(image);DeleteDC(dc);
    return file!=nullptr;
}
