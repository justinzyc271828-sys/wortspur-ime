#pragma once
#include "engine.hpp"
#include "types.hpp"

namespace wort {
struct Ink {
    COLORREF paper=RGB(248,250,248),white=RGB(255,255,255),text=RGB(24,44,38),
        sub=RGB(74,96,88),green=RGB(13,93,69),tint=RGB(227,244,235),
        line=RGB(205,218,210),onGreen=RGB(255,255,255),warm=RGB(145,62,25);
    bool contrast=false;
    Ink(){
        HIGHCONTRASTW hc{sizeof hc};
        contrast=SystemParametersInfoW(SPI_GETHIGHCONTRAST,sizeof hc,&hc,0)&&(hc.dwFlags&HCF_HIGHCONTRASTON);
        if(contrast){
            paper=white=GetSysColor(COLOR_WINDOW);
            sub=text=line=warm=GetSysColor(COLOR_WINDOWTEXT);
            green=GetSysColor(COLOR_HIGHLIGHT);onGreen=GetSysColor(COLOR_HIGHLIGHTTEXT);
            tint=white;
        }
    }
};
struct Visual {
    enum Face {Fine,Body,Label,Word,Lead,Heading,Count};
    UINT dpi=96;
    Ink ink;
    HFONT fonts[Count]{};
    int px(int n)const{return MulDiv(n,dpi,96);}
    void reset(UINT d){
        if(!d)d=96;
        if(dpi==d)return;
        for(auto& f:fonts)if(f){DeleteObject(f);f=nullptr;}
        dpi=d;
    }
    ~Visual(){reset(dpi+1);}
    HFONT font(Face face){
        constexpr int sizes[]={13,14,14,18,22,25};
        auto& f=fonts[face];
        if(!f)f=CreateFontW(-px(sizes[face]),0,0,0,face==Label||face==Word||face==Heading?FW_SEMIBOLD:FW_NORMAL,
            FALSE,FALSE,FALSE,DEFAULT_CHARSET,OUT_DEFAULT_PRECIS,CLIP_DEFAULT_PRECIS,CLEARTYPE_QUALITY,DEFAULT_PITCH,
            face>=Word?L"Segoe UI":L"Microsoft YaHei UI");
        return f;
    }
    void type(HDC dc,View value,RECT r,Face face,COLORREF fg,UINT align=DT_LEFT){
        const auto old=SelectObject(dc,font(face));
        SetBkMode(dc,TRANSPARENT);SetTextColor(dc,fg);
        DrawTextW(dc,value.data(),(int)value.size(),&r,DT_SINGLELINE|DT_END_ELLIPSIS|DT_NOPREFIX|DT_VCENTER|align);
        SelectObject(dc,old);
    }
    void box(HDC dc,RECT r,COLORREF bg,int radius=0,COLORREF border=CLR_INVALID){
        SetDCBrushColor(dc,bg);
        if(!radius&&border==CLR_INVALID){FillRect(dc,&r,(HBRUSH)GetStockObject(DC_BRUSH));return;}
        auto brush=SelectObject(dc,GetStockObject(DC_BRUSH));
        auto pen=SelectObject(dc,GetStockObject(border==CLR_INVALID?NULL_PEN:DC_PEN));
        if(border!=CLR_INVALID)SetDCPenColor(dc,border);
        const int d=px(radius*2);
        RoundRect(dc,r.left,r.top,r.right,r.bottom,d,d);
        SelectObject(dc,pen);SelectObject(dc,brush);
    }
};
}
