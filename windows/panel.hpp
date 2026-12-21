#pragma once
#include "visual.hpp"
#include "reader.hpp"
#include <dwmapi.h>
#include <uxtheme.h>
#pragma comment(lib,"dwmapi.lib")
#pragma comment(lib,"uxtheme.lib")

namespace wort {
enum Gesture { Revert=-1,Forms=-2,ShowLater=-3,Page=-5,Cancel=-7,Preview=-8,CheckChat=-9,
               OpenChat=-40,Lexicon=-41,KeepOriginal=-42,ToggleStudy=-43,SettleChat=-44,ReadyLookup=-45,
               NextReading=-46,Stage=-60,ReadTile=-110 };
// Owned, non-activating candidate window. No hooks, clipboard access or key injection.
class Panel : private Visual {
    HWND hwnd=nullptr,root=nullptr;
    UINT_PTR clock=0,timer=0;
    static constexpr wchar_t cls[]=L"Wortspur.Candidate.741c54a1";
    int count=0,base=0,active=0,width=0,height=0,lastX=0,lastY=0;
    bool forms=false,blocked=false,chip=false,books=false,remember=true,buffered=false;
    int deferred=0,hover=-100,pressed=-100;
    Text foot,guide,prompt,more;
    Reading note;
    int notes=0,noteIndex=0;
    std::vector<Choice> tiles;
    int offset() const {return prompt.empty()?0:px(32);}
    int strip()const{return px(96)+offset();}
    int cell()const{return (width-2*px(5))/(std::max)(1,(int)tiles.size());}
    void cancel(){if(hwnd && timer)KillTimer(hwnd,timer);timer=0;}
    bool continues(int i)const{
        const auto& x=tiles[i];
        return !prompt.empty()&&!blocked&&(!x.id.empty()||x.source==L"语法")&&x.text!=x.query;
    }
    int hit(int x,int y,bool right=false)const{
        if(x<0||y<0||x>=width||y>=height)return -100;
        if(chip)return OpenChat;
        if(tiles.empty())return -100;
        int top=offset();
        if(y>=strip()){
            if(notes>1&&x>=width-px(83)&&y<strip()+px(37))return NextReading;
            return -100;
        }
        if(y<top){
            if(x>=width-px(37))return Cancel;
            if(x>=width-px(101)&&!blocked)return ToggleStudy;
            if(x>=width-px(149)&&!blocked&&count&&tiles[active].text!=tiles[active].query)return KeepOriginal;
            return -100;
        }
        if(blocked)return y>=top+px(63)?Cancel:-100;
        if(y<top+px(63)){
            const int i=(x-px(5))/cell();
            if(i>=0&&i<(int)tiles.size()){
                const auto& item=tiles[i];
                if(!right&&prompt.empty()&&((item.source==L"查词"&&item.text==item.query)||item.source==L"词典"))
                    return ReadTile-base-i;
                if(!right&&continues(i)&&x>=px(5)+(i+1)*cell()-px(40))return Stage-base-i;
                return right?-(10+base+i):base+i;
            }
        }else if(x>=width-px(64)&&!more.empty())return Forms;
        else if(x>=width-px(more.empty()?64:120)&&!guide.empty())return tiles[active].source==L"词典"?Lexicon:base+active;
        else if(books&&x>=width-px(more.empty()?118:174))return Lexicon;
        else if(count>3&&x<px(61))return Page;
        return -100;
    }
    static LRESULT CALLBACK proc(HWND h,UINT m,WPARAM w,LPARAM l) noexcept {
        auto p=reinterpret_cast<Panel*>(GetWindowLongPtrW(h,GWLP_USERDATA));
        if(m==WM_NCCREATE){
            p=static_cast<Panel*>(reinterpret_cast<CREATESTRUCTW*>(l)->lpCreateParams);
            SetWindowLongPtrW(h,GWLP_USERDATA,reinterpret_cast<LONG_PTR>(p));
        }
        if(!p)return DefWindowProcW(h,m,w,l);
        switch(m){
        case WM_MOUSEACTIVATE:return MA_NOACTIVATE;
        case WM_CREATE:p->buffered=SUCCEEDED(BufferedPaintInit());return 0;
        case WM_NCDESTROY:
            if(p->buffered)BufferedPaintUnInit();
            p->buffered=false;p->cancel();p->hwnd=nullptr;SetWindowLongPtrW(h,GWLP_USERDATA,0);break;
        case WM_TIMER:
            if(w && w==p->timer && p->pick){
                // Never change the target underneath an in-progress mouse click.
                if(p->deferred==SettleChat && p->pressed!=-100 && GetCapture()==h)return 0;
                p->cancel();p->pick(p->owner,p->deferred);
            }
            return 0;
        case WM_MOUSEMOVE:{
            int i=p->hit((short)LOWORD(l),(short)HIWORD(l));
            if(i!=p->hover){
                p->hover=i;InvalidateRect(h,nullptr,FALSE);
                TRACKMOUSEEVENT track{sizeof track,TME_LEAVE,h};TrackMouseEvent(&track);
            }
            SetCursor(LoadCursorW(nullptr,i==-100?IDC_ARROW:IDC_HAND));return 0;
        }
        case WM_MOUSELEAVE:p->hover=-100;InvalidateRect(h,nullptr,FALSE);return 0;
        case WM_ERASEBKGND:return 1;
        case WM_PRINTCLIENT:try{p->paint((HDC)w);}catch(...){}return 0;
        case WM_PAINT:{
            PAINTSTRUCT ps{};
            HDC dc=BeginPaint(h,&ps);
            // Present text and background together, including a fast path
            // for the host if Win32 cannot provide a compatible buffer.
            HDC back=nullptr;
            RECT bounds{0,0,p->width,p->height};
            auto buffer=p->buffered?BeginBufferedPaint(dc,&bounds,BPBF_COMPATIBLEBITMAP,nullptr,&back):nullptr;
            bool ok=false;
            try{p->paint(buffer?back:dc);ok=true;}catch(...){}
            if(buffer)EndBufferedPaint(buffer,ok);
            EndPaint(h,&ps);
            return 0;
        }
        case WM_LBUTTONDOWN:case WM_RBUTTONDOWN:
            p->pressed=p->hit((short)LOWORD(l),(short)HIWORD(l),m==WM_RBUTTONDOWN);
            if(p->timer&&p->deferred==SettleChat&&p->pressed!=-100)SetCapture(h);
            return 0;
        case WM_CANCELMODE:case WM_CAPTURECHANGED:
            p->pressed=-100;break;
        case WM_LBUTTONUP:case WM_RBUTTONUP:{
            int i=p->hit((short)LOWORD(l),(short)HIWORD(l),m==WM_RBUTTONUP);
            const int pressed=std::exchange(p->pressed,-100);
            if(GetCapture()==h)ReleaseCapture();
            if(p->pick&&i!=-100&&pressed==i)p->pick(p->owner,i);
            return 0;
        }
        }
        return DefWindowProcW(h,m,w,l);
    }
    // Line breaks are measured with the drawing font at the host DPI. The
    // whole detail area is inert except for its explicit next-sense control.
    int article(HDC dc,int w,bool render){
        if(!notes)return 0;
        const int left=px(17),right=w-px(17),start=strip();
        int y=start+px(37);
        auto paragraph=[&](const Text& line,int x,Face face,COLORREF fg){
            if(line.empty())return;
            auto old=SelectObject(dc,font(face));
            RECT r{x,y,right,y};
            constexpr UINT flags=DT_WORDBREAK|DT_NOPREFIX|DT_EDITCONTROL;
            DrawTextW(dc,line.c_str(),(int)line.size(),&r,flags|DT_CALCRECT);
            r.right=right;
            if(render){
                SetBkMode(dc,TRANSPARENT);SetTextColor(dc,fg);
                DrawTextW(dc,line.c_str(),(int)line.size(),&r,flags|DT_END_ELLIPSIS);
            }
            SelectObject(dc,old);y=r.bottom+px(4);
        };
        if(render){
            box(dc,{left,start,right,start+1},ink.line);
            const int edge=notes>1?w-px(81):w-px(9);
            const auto heading=note.title()+(note.hint.empty()?Text():L"   "+note.hint);
            type(dc,heading,{left,start+px(3),edge-px(88),y},Label,ink.green);
            type(dc,note.credit,{edge-px(86),start+px(3),edge-px(8),y},Fine,ink.sub,DT_RIGHT);
            if(notes>1){
                const Text next=std::to_wstring(noteIndex+1)+L" / "+std::to_wstring(notes)+L"   ›";
                type(dc,next,{edge,start+px(3),right,y},Label,ink.green,DT_CENTER);
            }
        }
        paragraph(note.definition,left,Body,ink.text);
        if(!note.example.empty()){
            const int top=y+=px(5);
            paragraph(note.example,left+px(12),Body,ink.green);
            paragraph(note.translation,left+px(12),Fine,ink.sub);
            if(render)box(dc,{left,top+px(1),left+px(2),y-px(5)},ink.green);
        }
        return y-start+px(10);
    }
    void paint(HDC dc){
        const auto& c=ink;
        if(chip){
            RECT full{0,0,width,height};
            box(dc,full,hover==OpenChat?c.tint:c.white,0,c.line);
            type(dc,L"德语",full,Label,c.green,DT_CENTER);return;
        }
        if(tiles.empty())return;
        const int row=offset(), pad=px(6);
        box(dc,{0,0,width,height},c.white,0,c.line);
        if(row){
            type(dc,prompt,{px(15),px(4),width-px(blocked?42:152),row},Body,blocked?c.warm:c.text);
            if(!blocked){
                if(tiles[active].text!=tiles[active].query)type(dc,L"原文",{width-px(149),0,width-px(101),row},Fine,c.sub,DT_CENTER);
                type(dc,remember?L"记词  ✓":L"不记词",{width-px(101),0,width-px(35),row},Fine,remember?c.green:c.sub,DT_CENTER);
            }
            type(dc,L"×",{width-px(34),0,width,row},Word,c.sub,DT_CENTER);
        }
        for(int i=0;i<(int)tiles.size();++i){
            const auto& t=tiles[i];
            const int x=px(5)+i*cell(),end=x+cell();
            const bool on=i==active;
            const auto fg=on?(c.contrast?c.onGreen:c.green):c.text;
            if(on){
                box(dc,{x,row+pad,end,row+px(61)},c.contrast?c.green:c.tint,6);
                box(dc,{x+px(5),row+px(17),x+px(8),row+px(50)},c.contrast?c.onGreen:c.green,2);
            }else if(hover==base+i)box(dc,{x,row+pad,end,row+px(61)},c.paper,6,c.line);
            const auto word=t.display();
            const Text label=t.source==L"查词"&&tiles[0].source==L"语法"&&t.text==t.query?L"原文 · "+t.meaning:
                t.source==L"接写"?t.meaning:t.meaning.empty()||(i>0&&t.id==tiles[0].id)?t.label:t.meaning+L" · "+t.label;
            const int right=end-px(continues(i)?40:6);
            type(dc,word,{x+px(15),row+px(7),right,row+px(35)},Word,fg);
            type(dc,label,{x+px(15),row+px(33),right,row+px(56)},Fine,on?fg:c.sub);
            if(continues(i)){
                box(dc,{right,row+px(17),right+1,row+px(50)},c.line);
                type(dc,L"续写",{right,row+px(5),end,row+px(61)},Fine,on?fg:c.green,DT_CENTER);
            }
        }
        int start=px(16);
        const int y=row+px(63);
        if(count>3){
            type(dc,std::to_wstring(base+active+1)+L"/"+std::to_wstring(count)+L"  ›",
                 {px(6),y,px(60),strip()-px(3)},Fine,c.green,DT_CENTER);
            start=px(62);
        }
        const int edge=width-px(more.empty()?8:64);
        const int bottom=strip()-px(3);
        auto action=[&](int l,int r,View text,bool main=false){
            RECT target{l,y,r,bottom};
            if(hover==hit((l+r)/2,y+1)&&!c.contrast)box(dc,target,c.tint,5);
            type(dc,text,target,main?Label:Fine,c.contrast?c.text:c.green,DT_CENTER);
        };
        if(!more.empty())action(edge,width-px(8),more);
        if(!guide.empty())action(edge-px(56),edge,guide,true);
        if(books)action(edge-px(110),edge-px(56),notes?L"收起":L"释义");
        type(dc,foot,{start,y,edge-px(guide.empty()?2:books?112:58),bottom},Fine,c.sub);
        if(notes)article(dc,width,true);
    }
public:
    void* owner=nullptr;
    void (*pick)(void*,int) noexcept=nullptr;
    Panel()=default;
    Panel(const Panel&)=delete;
    ~Panel(){destroy();}
    bool shown()const{return hwnd&&IsWindowVisible(hwnd);}
    bool visible()const{return !chip&&shown();}
    bool launcher()const{return chip&&shown();}
    void hide(){cancel();if(hwnd&&GetCapture()==hwnd)ReleaseCapture();if(shown())ShowWindow(hwnd,SW_HIDE);tiles.clear();prompt.clear();chip=false;hover=pressed=-100;}
    void destroy(){
        if(hwnd){DestroyWindow(hwnd);hwnd=nullptr;}
        if(module)UnregisterClassW(cls,module);
    }
    bool prepare(HWND host){
        HWND parent=GetAncestor(host,GA_ROOT);
        if(!parent || !IsWindowVisible(host) || IsIconic(parent))return false;
        if(hwnd && root!=parent)destroy();
        root=parent;
        if(!hwnd){
            WNDCLASSW wc{};
            wc.lpfnWndProc=proc;wc.hInstance=module;wc.hCursor=LoadCursorW(nullptr,IDC_ARROW);wc.lpszClassName=cls;
            if(!RegisterClassW(&wc)&&GetLastError()!=ERROR_CLASS_ALREADY_EXISTS)return false;
            hwnd=CreateWindowExW(WS_EX_NOACTIVATE|WS_EX_TOOLWINDOW,cls,L"Wortspur",WS_POPUP,
                  0,0,0,0,root,nullptr,module,this);
            if(!hwnd)return false;
            // Let Windows 11 clip its own corners. Earlier Windows versions
            // retain a rectangular border and never need a per-keystroke region.
            const DWM_WINDOW_CORNER_PREFERENCE corners=DWMWCP_ROUND;
            DwmSetWindowAttribute(hwnd,DWMWA_WINDOW_CORNER_PREFERENCE,&corners,sizeof corners);
        }
        return true;
    }
    bool later(HWND host,int action,UINT ms){
        if(!prepare(host))return false;
        cancel();deferred=action;timer=SetTimer(hwnd,++clock,ms,nullptr);return timer!=0;
    }
    bool entry(HWND host,RECT anchor,bool fallback){
        if(!prepare(host))return false;
        cancel();reset(GetDpiForWindow(host));
        RECT r{};if(!GetWindowRect(root,&r))return false;
        const int x=r.right-px(70),y=fallback?r.bottom-px(137):anchor.bottom+px(5);
        if(r.right-r.left<px(130)||r.bottom-r.top<px(100))return false;
        width=px(50);height=px(28);chip=true;tiles.clear();prompt.clear();
        SetWindowTextW(hwnd,L"Wortspur · 德语输入");
        lastX=x;lastY=(std::clamp)(y,(int)r.top+px(8),(int)r.bottom-height-px(10));
        if(!SetWindowPos(hwnd,HWND_TOP,x,lastY,width,height,SWP_NOACTIVATE|SWP_NOOWNERZORDER|SWP_SHOWWINDOW))return false;
        InvalidateRect(hwnd,nullptr,FALSE);
        return true;
    }
    bool show(HWND host,RECT caret,const std::vector<Choice>& list,int k,bool expanded,bool temporary,bool pause,View query={},bool warning=false,bool explain=false,bool save=true,bool missed=false,const Readings& cards={},int page=0){
        if(k<0 || k>=(int)list.size()||!prepare(host))return false;
        cancel();
        if(pause&&list[k].source==L"接写"){
            hide();
            if(later(host,ShowLater,310))return true;
        }else if(pause&&!visible()&&later(host,ShowLater,180))return true;
        if(chip)hide();
        if(!visible())SetWindowTextW(hwnd,L"Wortspur");
        remember=save;pressed=-100;
        reset(GetDpiForWindow(host));
        base=k/3*3;active=k-base;count=(int)list.size();blocked=warning;
        tiles.assign(list.begin()+base,list.begin()+(std::min)(base+3,count));
        prompt=query;forms=expanded;books=explain;
        notes=(int)cards.size();noteIndex=page;
        if(notes)note=cards.at(noteIndex);
        const auto& t=list[k];
        const bool read=t.source==L"查词"&&t.text==t.query;
        foot=read?t.tip:t.why;
        auto part=foot.find(L" · "+t.meaning);
        if(read&&part!=Text::npos)foot.erase(part,t.meaning.size()+3);
        if(temporary)foot=L"临时 · "+foot;
        else if(missed)foot=L"有记录未保存 · "+foot;
        more=warning?L"":forms?L"返回":
             t.id.empty()||t.id.starts_with(L"x:")||t.form!=t.text?L"":L"词形";
        guide=warning?L"":!prompt.empty()?L"写入":read?L"记下":t.source==L"词典"?(notes?L"收起":L"释义"):
             t.source==L"语法"?L"修改":t.source==L"接写"?L"补全":t.space?L"空格选":L"选词";
        if(warning)foot=L"尚未写入正文 · 点此取消";
        MONITORINFO mi{sizeof mi};
        if(!GetMonitorInfoW(MonitorFromRect(&caret,MONITOR_DEFAULTTONEAREST),&mi))return false;
        int maxWidth=(std::min)(px(540),(int)(mi.rcWork.right-mi.rcWork.left));
        const int next=prompt.empty()?(std::min)(maxWidth,px(tiles.size()==1?(books||t.source==L"词典"?482:420):tiles.size()==2?484:540)):maxWidth;
        int h=strip();
        if(notes){
            HDC dc=GetDC(hwnd);
            if(!dc)return false;
            h+=article(dc,next,false);
            ReleaseDC(hwnd,dc);
        }
        const bool sizeChanged=width!=next||height!=h;
        width=next;height=h;
        int x=(std::max)(mi.rcWork.left,(std::min)(caret.left,mi.rcWork.right-maxWidth));
        int y=caret.bottom+px(6);
        if(y+height>mi.rcWork.bottom)y=(std::max)(mi.rcWork.top,caret.top-height-px(6));
        y=(std::max)(y,(int)mi.rcWork.top);
        const bool shown=visible();
        if(!shown||sizeChanged||x!=lastX||y!=lastY){
            const UINT flags=SWP_NOACTIVATE|SWP_NOOWNERZORDER|SWP_NOCOPYBITS|(shown?SWP_NOZORDER:SWP_SHOWWINDOW);
            if(!SetWindowPos(hwnd,HWND_TOP,x,y,width,height,flags)||!IsWindowVisible(hwnd))return false;
            lastX=x;lastY=y;
        }
        InvalidateRect(hwnd,nullptr,FALSE);
        return true;
    }
};
}
