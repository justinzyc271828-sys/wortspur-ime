#pragma once
#include "visual.hpp"

namespace wort {
inline Text value(HWND edit){
    Text result(GetWindowTextLengthW(edit)+1,0);
    const auto n=GetWindowTextW(edit,result.data(),(int)result.size());
    result.resize(n);
    return result;
}
struct BookRow {
    Text id,lemma,meaning,tip;
    int help,typed,hits,late;
    bool due;
    Text status()const{
        if(id.empty())return L"离线词典";
        if(!help)return id.starts_with(L"r:")?L"参考词库":L"核心词库";
        return due?L"待回想":late?L"间隔答对 "+std::to_wstring(late):hits?L"已答对":typed?L"已手打":L"刚收录";
    }
    Text usage()const{
        if(!help)return {};
        return L"选用 "+std::to_wstring(help)+L"     手打 "+std::to_wstring(typed)+L"     答对 "+std::to_wstring(hits);
    }
    Text accessible()const{return (due?meaning:tip)+L"     "+usage()+L"     "+status();}
};
struct Desk : Visual {
    HWND w=nullptr;
    int page=0,index=0,filter=0;
    std::vector<Choice> rows;
    std::vector<BookRow> entries;
    int x=0,y=0,width=0,height=0,review=0;
    bool wrong=false;
    HWND ctrl(int id)const{return GetDlgItem(w,id);}
    void say(int id,const Text& s){if(value(ctrl(id))!=s)SetWindowTextW(ctrl(id),s.c_str());}
    void show(int id,bool yes){ShowWindow(ctrl(id),yes?SW_SHOWNA:SW_HIDE);}
    void enable(int id,bool yes){EnableWindow(ctrl(id),yes);}
    RECT rect(int l,int t,int r,int b)const{return {px(x+l),px(y+t),px(x+r),px(y+b)};}
    RECT frame(int W,int H)const{
        RECT bounds{0,0,px(W),px(H)};
        AdjustWindowRectExForDpi(&bounds,(DWORD)GetWindowLongPtrW(w,GWL_STYLE),FALSE,(DWORD)GetWindowLongPtrW(w,GWL_EXSTYLE),dpi);
        return {0,0,bounds.right-bounds.left,bounds.bottom-bounds.top};
    }
    void setFonts(){
        reset(GetDpiForWindow(w));
        for(HWND h=GetWindow(w,GW_CHILD);h;h=GetWindow(h,GW_HWNDNEXT)){
            int id=GetDlgCtrlID(h);
            Face face=(id==201||id==403)?Lead:id==401?Heading:id==409?Word:
                id==217||id==302?Label:id==226||id==407?Fine:Body;
            SendMessageW(h,WM_SETFONT,(WPARAM)font(face),FALSE);
        }
        SendMessageW(ctrl(301),LB_SETITEMHEIGHT,0,px(56));
    }
    void sizeWindow(){
        MONITORINFO mi{sizeof mi};
        if(!GetMonitorInfoW(MonitorFromWindow(w,MONITOR_DEFAULTTONEAREST),&mi))return;
        auto size=frame(746,524);
        auto work=mi.rcWork;
        const int a=work.right-work.left,b=work.bottom-work.top;
        int W=(std::min)(a,(int)size.right), H=(std::min)(b,(int)size.bottom);
        SetWindowPos(w,nullptr,work.left+(a-W)/2,work.top+(b-H)/2,W,H,SWP_NOZORDER|SWP_NOACTIVATE);
    }
    void layout(){
        RECT client{};GetClientRect(w,&client);
        const int W=MulDiv(client.right,96,dpi),H=MulDiv(client.bottom,96,dpi);
        if(!W||!H)return;
        x=(std::max)(20,(W-940)/2);y=0;
        width=W-2*x;height=H;
        const int a=width,b=height;
        review=(std::max)(0,(b-500)/3);
        auto place=[&](int id,int l,int t,int w,int h){
            const auto r=rect(l,t,l+w,t+h);
            SetWindowPos(ctrl(id),nullptr,r.left,r.top,r.right-r.left,r.bottom-r.top,SWP_NOZORDER|SWP_NOACTIVATE|SWP_NOREDRAW);
        };
        for(int j=0;j<3;j++)place(101+j,a/2-117+80*j,17,76,34);
        place(111,a-96,17,96,34);
        place(201,18,85,a-32,b-348);
        const int bar=b-253;
        place(110,188,bar+2,98,30);
        for(int j=0;j<4;j++)place(211+j,(page==2?26:14)+41*j,page==2?review+251:bar,36,34);
        place(219,a-270,bar,60,34);
        place(215,a-204,bar,88,34);place(216,a-110,bar,96,34);
        place(217,2,b-195,a-90,34);
        place(218,a-77,b-195,77,34);
        const int cell=(a-72)/3;
        for(int j=0;j<3;j++)place(221+j,j*(cell+8),b-150,cell,62);
        place(224,3*(cell+8),b-150,a-3*(cell+8),62);
        place(225,2,b-80,a-4,32);place(226,2,b-36,a-4,24);
        place(227,0,b-138,112,38);
        place(305,13,78,a-354,24);
        for(int j=0;j<3;j++)place(306+j,a-324+76*j,72,74,36);
        place(309,a-89,72,89,36);
        place(302,2,118,a-4,25);
        place(301,1,151,a-2,b-222);
        place(303,a-122,b-55,122,38);place(304,0,b-55,66,38);
        place(310,a-221,b-55,88,38);place(311,22,167,a-44,b-252);
        place(407,26,review+90,a-52,23);
        place(401,26,review+118,a-52,42);place(402,26,review+160,a-52,25);
        place(403,42,review+204,a-84,32);
        place(409,26,review+299,a-52,35);place(404,26,review+337,a-52,29);
        place(408,0,b-59,100,38);
        place(405,a-224,b-59,94,38);place(406,a-120,b-59,120,38);
        RedrawWindow(w,nullptr,nullptr,RDW_ERASE|RDW_INVALIDATE|RDW_ALLCHILDREN);
    }
    void paint(HDC dc){
        RECT client{};GetClientRect(w,&client);
        box(dc,client,ink.paper);
        auto icon=(HICON)SendMessageW(w,WM_GETICON,ICON_BIG,0);
        if(icon)DrawIconEx(dc,px(x),px(20),icon,px(28),px(28),0,nullptr,DI_NORMAL);
        type(dc,L"Wortspur",rect(37,12,152,55),Word,ink.text);
        const int a=width,b=height;
        auto edge=[&](int id){return GetFocus()==ctrl(id)?ink.green:ink.line;};
        if(!page){
            box(dc,rect(0,67,a,b-205),ink.white,11,edge(201));
            box(dc,rect(1,b-43,a-1,b-42),ink.line);
        }else if(page==1){
            box(dc,rect(0,71,a-336,109),ink.white,8,edge(305));
            box(dc,rect(0,150,a,b-70),ink.white,4,edge(301));
            if(entries.empty()){
                type(dc,filter||!value(ctrl(305)).empty()?L"没有匹配的词":L"选词后，回到这里找它",
                     rect(0,150,a,b-70),Word,ink.sub,DT_CENTER);
            }
        }else{
            box(dc,rect(0,review+67,a,b-78),ink.white,11,ink.line);
            box(dc,rect(26,review+194,a-26,review+243),ink.white,7,edge(403));
        }
    }
    INT_PTR colors(HDC dc,int id){
        bool white=id==110||id==201||id==301||id==305||id==311||(id>=401&&id<=404)||id==407||id==409;
        auto bg=white?ink.white:ink.paper;
        auto fg=id==409?(wrong?ink.warm:ink.green):
                 id==226||id==402||id==407||id==225||id==302?ink.sub:ink.text;
        SetTextColor(dc,fg);SetBkColor(dc,bg);SetDCBrushColor(dc,bg);
        return (INT_PTR)GetStockObject(DC_BRUSH);
    }
    void draw(DRAWITEMSTRUCT* d){
        const int id=d->CtlID;
        const bool tab=(id>=101&&id<=103)||(id>=306&&id<=308);
        const bool selected=tab&&(id==101+page||id==306+filter);
        const bool choice=id>=221&&id<=223,letter=id>=211&&id<=214;
        bool primary=id==303||id==406||id==227;
        bool disabled=d->itemState&ODS_DISABLED;
        bool pressed=d->itemState&ODS_SELECTED;
        bool on=selected||(choice&&id==221+index%3)||(id==301&&pressed);
        bool strong=(ink.contrast&&on)||(primary&&!disabled);
        COLORREF fg=strong?ink.onGreen:disabled?ink.sub:on||id==216||id==218?ink.green:ink.text;
        COLORREF bg=strong?ink.green:on||pressed?ink.tint:choice||id==301?ink.white:ink.paper;
        HDC dc=d->hDC;
        RECT r=d->rcItem;
        if(id==301){
            box(dc,r,bg);
            if(d->itemID>=entries.size())return;
            const auto& e=entries[d->itemID];
            const int x=r.left+px(16),y=r.top,z=r.right-px(16),mid=z-px(308);
            const auto sub=strong?ink.onGreen:ink.sub;
            type(dc,e.due?e.meaning:e.lemma,{x,y+px(3),mid,y+px(31)},Word,fg);
            const auto sep=e.tip.find(L" · ");
            const auto meaning=sep==Text::npos?e.meaning:e.tip.substr(sep+3);
            type(dc,e.due?L"先试着写出来":meaning,{x,y+px(29),mid,y+px(52)},Body,sub);
            type(dc,e.usage(),{mid+px(8),y,z-px(100),r.bottom},Body,sub);
            type(dc,e.status(),{z-px(99),y,z,r.bottom},Label,strong?fg:e.due?ink.green:ink.sub,DT_RIGHT);
            if(!on)box(dc,{x,r.bottom-px(1),z,r.bottom},ink.line);
        }else{
            box(dc,r,letter||id==110||(id>=215&&id<=216)||id==219?ink.white:ink.paper);
            if(id==216&&!disabled&&!pressed)bg=ink.tint;
            box(dc,r,bg,choice?9:7,choice&&on?ink.green:choice||letter?ink.line:CLR_INVALID);
            if(choice){
                const int i=index/3*3+id-221;
                if(i>=(int)rows.size())return;
                const auto& t=rows[i];
                const auto word=t.display();
                Text label=t.meaning.empty()||(i%3&&t.id==rows[i-i%3].id)?t.label:t.meaning+L" · "+t.label;
                if(t.source==L"查词"&&t.text==t.query)label=L"记下 · "+t.meaning;
                type(dc,word,{px(13),px(5),r.right-px(9),px(34)},Word,fg);
                type(dc,label,{px(13),px(32),r.right-px(9),px(57)},Fine,on?fg:ink.sub);
            }else{
                type(dc,value(d->hwndItem),r,letter?Word:primary||on?Label:Body,fg,DT_CENTER);
                if(selected)box(dc,{r.right/2-px(10),r.bottom-px(4),r.right/2+px(10),r.bottom-px(2)},fg);
            }
        }
        if((d->itemState&ODS_FOCUS)&&!(d->itemState&ODS_NOFOCUSRECT)){
            InflateRect(&r,-px(3),-px(3));DrawFocusRect(dc,&r);
        }
    }
};
}
