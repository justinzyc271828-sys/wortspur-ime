#pragma once
#include "types.hpp"
#include "engine.hpp"

namespace wort {
// Scope must be known before the first GetText. Unknown custom controls fail closed.
inline bool blocked(ITfContext* c,REFGUID key){
    ComPtr<ITfCompartmentMgr> mgr;
    ComPtr<ITfCompartment> item;
    if(FAILED(c->QueryInterface(IID_PPV_ARGS(&mgr)))||FAILED(mgr->GetCompartment(key,&item)))return true;
    VARIANT v{};
    auto hr=item->GetValue(&v);
    bool answer=FAILED(hr)||(v.vt==VT_I4&&v.lVal!=0);
    VariantClear(&v);
    return answer;
}
inline bool isWeixin(){
    // Only identify the host executable, never its title, contact, or document.
    wchar_t path[MAX_PATH]{};
    auto n=GetModuleFileNameW(nullptr,path,MAX_PATH);
    auto file=wcsrchr(path,L'\\');
    return n && n<MAX_PATH && file && (!_wcsicmp(file,L"\\Weixin.exe") || !_wcsicmp(file,L"\\WeChat.exe"));
}
inline bool shortDocument(ITfContext* c){
    TF_STATUS s{};return c && SUCCEEDED(c->GetStatus(&s)) && (s.dwStaticFlags&TF_SS_TRANSITORY);
}
// A password mask belongs to the control. Probe it once in this synchronous
// frame, never across edit notifications, timer callbacks or focus changes.
// Input scopes are range-specific and still checked before each span read.
struct WindowMask {
    HWND checked=nullptr;
    bool clear(HWND hwnd){
        if(GetWindowLongPtrW(hwnd,GWL_STYLE)&(ES_PASSWORD|ES_READONLY))return false;
        if(checked==hwnd)return true;
        const auto thread=GetWindowThreadProcessId(hwnd,nullptr);
        if(!thread)return false;
        if(thread==GetCurrentThreadId()){
            // The timeout API ignores its timeout for the calling queue.
            if(SendMessageW(hwnd,EM_GETPASSWORDCHAR,0,0)||!IsWindow(hwnd))return false;
            checked=hwnd;return true;
        }
        DWORD_PTR pw=0;
        return SendMessageTimeoutW(hwnd,EM_GETPASSWORDCHAR,0,0,SMTO_ABORTIFHUNG|SMTO_BLOCK|SMTO_ERRORONEXIT,8,&pw)&&!pw;
    }
};
inline bool permits(ITfContext* c,TfEditCookie ec,ITfRange *range,HWND hwnd,WindowMask& mask,bool insertOnly=false,bool* chat=nullptr){
    if(hwnd && (GetPropW(hwnd,noInput)||GetPropW(GetAncestor(hwnd,GA_ROOT),noInput)))return false;
    TF_STATUS status{};
    if(FAILED(c->GetStatus(&status)) || status.dwDynamicFlags&(TF_SD_READONLY|TF_SD_LOADING) ||
       blocked(c,GUID_COMPARTMENT_KEYBOARD_DISABLED)||blocked(c,GUID_COMPARTMENT_EMPTYCONTEXT))return false;
    wchar_t name[96]{};
    if(hwnd)GetClassNameW(hwnd,name,96);
    bool edit=!_wcsicmp(name,L"Edit")||!_wcsnicmp(name,L"RichEdit",8);
    if(edit&&!mask.clear(hwnd))return false;
    ComPtr<ITfReadOnlyProperty> prop;
    VARIANT v{};
    ComPtr<ITfInputScope> input;
    auto hr=c->GetAppProperty(GUID_PROP_INPUTSCOPE,&prop);
    if(SUCCEEDED(hr) && prop)hr=prop->GetValue(ec,range,&v);
    else if(SUCCEEDED(hr))return false;
    const bool unspecified=SUCCEEDED(hr) && v.vt==VT_EMPTY;
    if(hr==S_OK && v.vt==VT_UNKNOWN && v.punkVal)v.punkVal->QueryInterface(IID_PPV_ARGS(&input));
    VariantClear(&v);
    // A focused native RichEdit can expose SetInputScope on the HWND while its TSF store
    // returns E_FAIL. Require an explicit positive window scope. Never widen custom controls.
    const bool rich=!_wcsicmp(name,L"RichEdit50W") && hwnd==GetFocus() &&
        GetWindowThreadProcessId(hwnd,nullptr)==GetCurrentThreadId();
    // Some IME-only controls report no scope and expose no surrounding document. Only
    // the explicit insert command may address them. This flag never authorizes GetText.
    const bool explicitChat=insertOnly && !edit && (isWeixin() || (status.dwStaticFlags&TF_SS_TRANSITORY)) &&
                            (unspecified||hr==E_FAIL||hr==E_NOTIMPL);
    const bool windowScope=!input && (rich || explicitChat);
    if(windowScope){
        using Read=HRESULT(WINAPI*)(HWND,ITfInputScope**);
        auto query=reinterpret_cast<Read>(GetProcAddress(GetModuleHandleW(L"msctf.dll"),"TF_GetInputScope"));
        if(!query || (!explicitChat && hr!=E_FAIL))return false;
        auto r=query(hwnd,&input);
        if(r==S_FALSE && !input && explicitChat){if(chat)*chat=true;return true;}
        if(r!=S_OK || !input)return false;
    }
    if(!input)return unspecified && edit;
    InputScope* scopes=nullptr;
    UINT count=0;
    bool allow=SUCCEEDED(input->GetInputScopes(&scopes,&count)) && scopes && count>0 && count<64;
    for(UINT i=0;allow&&i<count;i++){
        if(chat&&(scopes[i]==IS_CHAT||scopes[i]==IS_CHAT_WITHOUT_EMOJI))*chat=true;
        if(windowScope){
            allow=scopes[i]==IS_CHAT || scopes[i]==IS_CHAT_WITHOUT_EMOJI || scopes[i]==IS_TEXT ||
                  (explicitChat && scopes[i]==IS_DEFAULT);
            continue;
        }
        switch(scopes[i]){
        case IS_DEFAULT:case IS_TEXT:case IS_CHAT:case IS_CHAT_WITHOUT_EMOJI:case IS_SEARCH:
        case IS_SEARCH_INCREMENTAL:case IS_NATIVE_SCRIPT:break;
        default:allow=false;
        }
    }
    CoTaskMemFree(scopes);
    return allow;
}
struct Frame {
    WindowMask mask;
    ComPtr<ITfRange> caret;
    ComPtr<ITfContextView> view;
    bool pending=false,chat=false,fallback=false;
    size_t selected=0;
    bool samePosition(TfEditCookie ec,ITfRange* prior)const{
        BOOL same=FALSE;
        return prior && caret && caret->IsEqualStart(ec,prior,TF_ANCHOR_START,&same)==S_OK && same &&
            caret->IsEqualEnd(ec,prior,TF_ANCHOR_END,&same)==S_OK && same;
    }
    Text left,right;
    RECT area{};
    HWND hwnd=nullptr;
    bool locate(ITfContext* c,TfEditCookie ec,bool insertOnly=false,bool allowSelection=false,bool needRect=true){
        mask={};
        if((FAILED(c->GetActiveView(&view))||!view) && !insertOnly)return false;
        if(!view || FAILED(view->GetWnd(&hwnd))||!hwnd || (insertOnly && !IsWindowVisible(hwnd)))hwnd=GetFocus();
        if(!hwnd || !IsWindowVisible(hwnd))return false;
        if(allowSelection || insertOnly){
            // TSF can fetch a run while resolving an interior range's properties.
            // Preflight the field scope at its boundary, then validate the actual span.
            ComPtr<ITfRange> end;
            if(SUCCEEDED(c->GetEnd(ec,&end)) && end){
                if(!permits(c,ec,end.Get(),hwnd,mask,insertOnly))return false;
            }else if(!insertOnly)return false;
        }
        TF_SELECTION sel{};
        ULONG count=0;
        const auto status=c->GetSelection(ec,TF_DEFAULT_SELECTION,1,&sel,&count);
        if(SUCCEEDED(status) && count==1 && sel.range)caret.Attach(sel.range);
        else{
            ComPtr<ITfInsertAtSelection> insert;
            if(!insertOnly || FAILED(c->QueryInterface(IID_PPV_ARGS(&insert))) ||
               insert->InsertTextAtSelection(ec,TF_IAS_QUERYONLY,L"",0,&caret)!=S_OK || !caret)return false;
        }
        BOOL empty=FALSE;
        if(sel.style.fInterimChar||FAILED(caret->IsEmpty(ec,&empty)))return false;
        selected=empty?0:1;
        if(selected&&(!allowSelection||insertOnly||isWeixin()))return false;
        if(!permits(c,ec,caret.Get(),hwnd,mask,insertOnly,&chat))return false;
        if(insertOnly && GetFocus() && GetAncestor(GetFocus(),GA_ROOT)!=GetAncestor(hwnd,GA_ROOT))return false;
        return !needRect||place(ec,insertOnly);
    }
    // GetTextExt can force the host to lay out its document. A silent edit
    // still validates every input scope, but has no panel to position.
    bool place(TfEditCookie ec,bool insertOnly=false){
        BOOL clipped=FALSE;
        if(!view || FAILED(view->GetTextExt(ec,caret.Get(),&area,&clipped)) || clipped || area.bottom<=area.top){
            GUITHREADINFO gui{sizeof gui};
            if(!GetGUIThreadInfo(GetCurrentThreadId(),&gui) || gui.hwndCaret!=hwnd || gui.rcCaret.bottom<=gui.rcCaret.top){
                if(!insertOnly){pending=true;return false;}
                RECT bounds{};
                if(!GetWindowRect(GetAncestor(hwnd,GA_ROOT),&bounds))return false;
                // Deliberately avoid reading or locating any host text via accessibility.
                const UINT dpi=GetDpiForWindow(hwnd);
                const LONG x=bounds.left+(std::max)(12L,(bounds.right-bounds.left-MulDiv(540,dpi,96))/2);
                area={x,bounds.bottom-MulDiv(162,dpi,96),x+1,bounds.bottom-MulDiv(144,dpi,96)};
                fallback=true;
                return true;
            }
            area=gui.rcCaret;
            MapWindowPoints(hwnd,nullptr,reinterpret_cast<POINT*>(&area),2);
        }
        return true;
    }
    bool insert(ITfContext* c,TfEditCookie ec,View text){
        ComPtr<ITfInsertAtSelection> owner;
        ComPtr<ITfRange> span;
        if(text.empty() || FAILED(c->QueryInterface(IID_PPV_ARGS(&owner))))return false;
        // No TF_IAS_NO_DEFAULT_COMPOSITION. TSF supplies the composition for legacy editors.
        if(owner->InsertTextAtSelection(ec,0,text.data(),(LONG)text.size(),&span)!=S_OK)return false;
        if(span && SUCCEEDED(span->Collapse(ec,TF_ANCHOR_END))){
            TF_SELECTION where{span.Get(),{TF_AE_NONE,FALSE}};c->SetSelection(ec,1,&where);
        }
        return true;
    }
    bool read(ITfContext* c,TfEditCookie ec,bool explicitRange=false,bool needRect=true){
        if(!locate(c,ec,false,explicitRange,needRect))return false;
        ULONG count=0;
        ComPtr<ITfRange> span;
        wchar_t buffer[96]{},rangeText[72]{};
        LONG shift=0;
        TF_HALTCOND halt{nullptr,TF_ANCHOR_START,TF_HF_OBJECT};
        if(FAILED(caret->Clone(&span)))return false;
        // Only deliberate lookup may read a non-empty selection. Require the entire
        // range to fit before offering to replace it, including mixed/embedded text.
        if(selected){
            BOOL done=FALSE;
            if(span->GetText(ec,TF_TF_MOVESTART,rangeText,72,&count)!=S_OK || !count ||
               span->IsEmpty(ec,&done)!=S_OK || !done)return false;
            selected=count;
            if(FAILED(caret->Clone(span.ReleaseAndGetAddressOf())))return false;
        }
        if(FAILED(span->ShiftStart(ec,-(96-(LONG)selected),&shift,&halt))||
           !permits(c,ec,span.Get(),hwnd,mask) || FAILED(span->GetText(ec,0,buffer,96,&count)))return false;
        if(selected && (shift>0 || count!=selected+size_t(-shift) ||
            View(buffer,count).substr(count-selected)!=View(rangeText,selected)))return false;
        left.assign(buffer,count);
        if(FAILED(caret->Clone(span.ReleaseAndGetAddressOf()))||
           (selected && FAILED(span->Collapse(ec,TF_ANCHOR_END))) || FAILED(span->ShiftEnd(ec,14,&shift,&halt))||
           (shift>0 && !permits(c,ec,span.Get(),hwnd,mask)) || FAILED(span->GetText(ec,0,buffer,14,&count)))return false;
        right.assign(buffer,count);
        return true;
    }
    bool replace(ITfContext* c,TfEditCookie ec,View from,View to){
        if(from.empty() || !left.ends_with(from))return false;
        ComPtr<ITfRange> span;
        LONG shift=0;
        if(FAILED(caret->Clone(&span)))return false;
        if(selected){if(from.size()!=selected)return false;}
        else if(FAILED(span->ShiftStart(ec,-(LONG)from.size(),&shift,nullptr))||shift!=-(LONG)from.size())return false;
        if(span->SetText(ec,0,to.data(),(LONG)to.size())!=S_OK)return false;
        // The edit is committed. A failed caret repair must never replay Tab.
        if(SUCCEEDED(span->Collapse(ec,TF_ANCHOR_END))){
            TF_SELECTION sel{span.Get(),{TF_AE_NONE,FALSE}};
            if(c->SetSelection(ec,1,&sel)==S_OK)caret=span;
            else caret.Reset();
        }
        return true;
    }
};
}
