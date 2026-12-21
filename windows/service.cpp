#include "context.hpp"
#include "typing.hpp"
#include "panel.hpp"
#include "dictionary.hpp"
#include <atomic>
#include <functional>

namespace wort {
static std::atomic<long> live=0;
struct Count {
    std::atomic<ULONG> refs{1};
    Count(){live++;}
    ~Count(){live--;}
};
class Session final : public ITfEditSession,public Count {
public:
    std::function<HRESULT(TfEditCookie)> work;
    STDMETHODIMP QueryInterface(REFIID iid,void **obj)override{
        if(!obj)return E_POINTER;
        *obj=(iid==IID_IUnknown||iid==__uuidof(ITfEditSession))?static_cast<ITfEditSession*>(this):nullptr;
        if(!*obj)return E_NOINTERFACE;
        AddRef();return S_OK;
    }
    STDMETHODIMP_(ULONG) AddRef()override{return ++refs;}
    STDMETHODIMP_(ULONG) Release()override{auto n=--refs;if(!n)delete this;return n;}
    STDMETHODIMP DoEditSession(TfEditCookie ec)override{
        try{return work?work(ec):E_ABORT;}catch(...){return E_FAIL;}
    }
};
struct Sink {
    ComPtr<ITfSource> source;
    DWORD cookie=TF_INVALID_COOKIE;
    void clear(){
        const auto old=std::exchange(cookie,TF_INVALID_COOKIE);
        auto s=std::move(source);
        if(s && old!=TF_INVALID_COOKIE)s->UnadviseSink(old);
    }
    template<class T> HRESULT set(IUnknown *host,T *value){
        clear();
        auto hr=host->QueryInterface(IID_PPV_ARGS(&source));
        if(FAILED(hr))return hr;
        return source->AdviseSink(__uuidof(T),value,&cookie);
    }
};
class Service final : public ITfTextInputProcessorEx,public ITfKeyEventSink,
                      public ITfThreadMgrEventSink,public ITfTextEditSink,public ITfTextLayoutSink,public ITfThreadFocusSink,
                      public ITfFunctionProvider,public ITfFnGetPreferredTouchKeyboardLayout,public Count {
    ComPtr<ITfThreadMgr> manager;
    ComPtr<ITfContext> ctx;
    Sink threadSink, docSink, focusSink, layoutSink;
    ComPtr<ITfRange> position,waiting;
    ComPtr<ITfSourceSingle> functions;
    TfClientId client=TF_CLIENTID_NULL;
    bool active=false,editing=false,advised=false;
    TypingData typing;
    std::vector<Choice> choices;
    std::vector<Choice> pendingChoices;
    unsigned settleRetries=0;
    Panel panel;
    Reader reader;
    Readings cards;
    int card=0;
    int index=0;
    bool expanded=false,selection=false,canChat=false;
    size_t stamp=0;
    RECT anchor{};
    HWND host=nullptr,bound=nullptr;
    // The explicit panel owns only what the user enters after opening it.
    ComPtr<ITfContext> composer;
    const bool chat=isWeixin();
    HWND inputWindow=nullptr;
    Text draft,warning;
    bool remember=true,coldDraft=false,layoutDue=false;
    struct Part {Text id,form,prior;size_t end;};
    std::vector<Part> parts;
    struct Undo {
        Text id,original,inserted;
        size_t stamp=0,width=0;
        bool boundary=false;
        bool matches(const Frame& f)const{
            // A shorter replacement can expose previously unseen letters at the 96-character boundary.
            return !inserted.empty() && f.left.size()>=width &&
                fingerprint(View(f.left).substr(f.left.size()-width),f.right)==stamp;
        }
    } undo;
    // Track continuity without retaining a keystroke log. A boundary is required to count direct use.
    Spelling spelling;
    void offerChat(){
        if(!active||!ctx||composer||selection||!choices.empty())return;
        HWND focus=GetFocus();
        if(!focus&&chat){
            ComPtr<ITfContextView> view;
            if(SUCCEEDED(ctx->GetActiveView(&view))&&view)view->GetWnd(&focus);
        }
        if(focus)panel.later(focus,CheckChat,130);
    }
    void close(){
        cards.clear();card=0;coldDraft=layoutDue=false;settleRetries=0;
        composer.Reset();inputWindow=nullptr;draft.clear();warning.clear();parts.clear();choices.clear();pendingChoices.clear();index=0;selection=expanded=false;stamp=0;panel.hide();
        if(chat||canChat)offerChat();
    }
    void reset(){
        bound=nullptr;close();undo={};spelling={};position.Reset();waiting.Reset();
    }
    void observe(ITfDocumentMgr *doc,bool repeat=false){
        // A background document can change its stack without displacing
        // this composer. Only the live foreground context may keep a draft.
        if(repeat&&composer&&doc&&active&&position){
            ComPtr<ITfContext> top;
            if(doc->GetTop(&top)==S_OK&&equal(top.Get(),composer.Get())&&focused(top.Get())){
                try{if(!editing)settleDraft(true);}catch(...){reset();}
                return;
            }
        }
        ctx.Reset();canChat=false;reset();layoutSink.clear();docSink.clear();
        if(doc&&SUCCEEDED(doc->GetTop(&ctx))&&ctx&&FAILED(docSink.set(ctx.Get(),static_cast<ITfTextEditSink*>(this)))&&!chat)
            ctx.Reset();
        if(ctx){
            layoutSink.set(ctx.Get(),static_cast<ITfTextLayoutSink*>(this));
            if(active)typing.warm();
            offerChat();
        }
    }
    void current(){
        ComPtr<ITfDocumentMgr> doc;
        if(manager)manager->GetFocus(&doc);
        observe(doc.Get(),true);
    }
    bool canHandle(ITfContext *c)const{
        return active && client && equal(c,ctx.Get()) && !editing;
    }
    Study& data(){return typing.data();}
    bool record(View id,View form={},bool reverse=false)noexcept{
        // The host edit is already committed. A book failure must never pass
        // Tab through, reapply text or keep the editing lock held.
        if(id.empty())return false;
        try{return typing.update({reverse?L"undo":L"help",id,form});}
        catch(...){return false;}
    }
    Text entryWord(const Choice& item)const{
        if(!item.id.empty()||item.source==L"词典")return headword(item.head)?item.head:Text();
        if(!composer||draft.empty()||!pendingChoices.empty()||draft.find_first_of(L"@:/\\")!=Text::npos)return {};
        const auto word=View(draft).substr(draft.find_last_of(L" ")+1);
        return word.size()>=4&&headword(word)?Text(word):Text();
    }
    void draw(bool automatic=false,bool keepCard=false){
        if(!keepCard){cards.clear();card=0;}
        if(choices.empty()){close();return;}
        const auto& top=choices[index];
        const bool pause=automatic && (top.delayed || top.source==L"德语" || top.source==L"语法" || (top.query.size()<=3 && top.source!=L"中文"));
        Text prompt;
        if(composer)prompt=draft.empty()?L"输入拼音、英语或德语短句":(draft.size()>26?L"…"+draft.substr(draft.size()-26):draft)+L"│";
        if(!warning.empty())prompt=warning;
        const bool explain=warning.empty()&&top.source!=L"词典"&&top.source!=L"语法"&&!coldDraft&&!entryWord(top).empty();
        if(!panel.show(host,anchor,choices,index,expanded,typing.temporary(),pause,prompt,!warning.empty(),explain,remember,typing.missed(),cards,card))close();
        else if(composer&&!draft.empty()&&warning.empty()&&coldDraft)panel.later(host,ReadyLookup,24);
        else if(composer&&!pendingChoices.empty()&&warning.empty()&&!panel.later(host,SettleChat,210)){
            revealDraft();draw();
        }
    }
    void lookup(Frame& f,TfEditCookie ec,View expandId={},bool manual=false){
        selection=f.selected!=0;
        choices=data().engine.at(f.left,f.right,f.selected,manual||selection,expandId);
        if(!manual&&!choices.empty()&&!f.place(ec)){
            close();
            if(f.pending)waiting=f.caret;
            return;
        }
        if(!choices.empty()&&(manual||selection||!f.right.empty()||spelling.typedLength!=choices[0].query.size()))
            choices[0].space=false;
        if(selection&&expandId.empty()&&f.selected<=42&&
           (choices.empty()||choices[0].source.starts_with(L"近似")||choices[0].source==L"德语")){
            const auto word=View(f.left).substr(f.left.size()-f.selected);
            if(headword(word)&&data().engine.call({L"single",f.left,f.right,word})["ok"].yes()){
                auto info=reader.find(word);
                if(info.empty()){
                    const auto extra=localMatch(word);
                    if(extra.mask&&extra.head!=word)info=reader.find(extra.head);
                }
                if(!info.empty()){
                    Choice item{};
                    const auto& article=info.front();
                    const auto& lemma=article.head;
                    if(lemma!=word){
                        const auto known=data().engine.at(lemma,L"",lemma.size(),true);
                        for(const auto& entry:known)if(entry.source==L"查词"&&entry.head==lemma){
                            item=entry;item.label=L"词形 · "+lemma;break;
                        }
                    }
                    item.text=item.query=word;item.head=lemma;
                    if(item.id.empty()){
                        item.source=L"词典";
                        item.meaning=article.hint;
                        item.label=article.title();
                        item.why=article.inflection.empty()?L"离线查词 · 原文不变":article.inflection+L" · "+item.text+L" → "+item.head;
                    }
                    choices={std::move(item)};
                }
            }
        }
        index=0;expanded=!expandId.empty();
        stamp=fingerprint(f.left,f.right);host=f.hwnd;bound=GetFocus();anchor=f.area;
        draw(!manual && !selection && !expanded);
    }
    void changed(ITfContext* c,TfEditCookie ec,ITfRange* deferred=nullptr){
        waiting.Reset();
        Frame f;
        if(!f.read(c,ec,false,false)){
            if(f.selected&&!deferred){moved(c,ec);return;}
            reset();
            if(f.pending && (!deferred || f.samePosition(ec,deferred)))waiting=f.caret;
            return;
        }
        if(deferred && !f.samePosition(ec,deferred)){reset();return;}
        if(undo.matches(f) && f.samePosition(ec,position.Get()))return;
        canChat=f.chat;
        undo={};position=f.caret;
        typing.warm();
        if(!deferred)spelling.feed(typing,f.left,f.right);
        if(f.left.empty() || (iswspace(f.left.back())&&
            (f.left.back()!=L' '||f.left.size()<8||!f.right.empty()||!typing.ready()))){close();return;}
        if(f.left.size()==1&&f.left.front()<128&&iswalpha(f.left.front())){
            close();return;
        }
        if(!typing.ready()){
            close();host=f.hwnd;bound=GetFocus();stamp=fingerprint(f.left,f.right);
            if(typing.loading()&&bound)panel.later(host,ReadyLookup,24);
            return;
        }
        lookup(f,ec);
    }
    void readyLookup(){
        const HWND expected=composer?inputWindow:bound;
        if(!canHandle(ctx.Get())||!expected||GetFocus()!=expected||selection||!position)return;
        if(!typing.ready()){
            if(typing.loading())panel.later(host,ReadyLookup,24);
            return;
        }
        if(composer){settleDraft();return;}
        auto target=ctx;
        sync(target.Get(),false,[&](TfEditCookie ec){
            Frame f;
            if(!f.read(target.Get(),ec,false,false)||f.hwnd!=host||bound!=GetFocus()||
               !f.samePosition(ec,position.Get())||stamp!=fingerprint(f.left,f.right))return S_FALSE;
            lookup(f,ec);return S_OK;
        });
    }
    template<class Fn> bool sync(ITfContext* c,bool write,Fn fn,bool* busy=nullptr){
        if(!active || !client || !c || editing)return false;
        ComPtr<ITfContext> target=c;
        ComPtr<Session> task;task.Attach(new Session);
        task->work=[&](TfEditCookie ec)->HRESULT{return active?fn(ec):E_ABORT;};
        editing=true;
        HRESULT result=E_FAIL;
        auto hr=target->RequestEditSession(client,task.Get(),TF_ES_SYNC|(write?TF_ES_READWRITE:TF_ES_READ),&result);
        task->work=nullptr;editing=false;
        if(busy)*busy=hr==TF_E_LOCKED||hr==TF_E_SYNCHRONOUS||(hr==S_OK&&result==TF_E_SYNCHRONOUS);
        return SUCCEEDED(hr) && result==S_OK;
    }
    void chatEntry(){
        if(!canHandle(ctx.Get())||!focused(ctx.Get())||selection||composer||!choices.empty()){
            if(panel.launcher())panel.hide();
            return;
        }
        Frame f;
        auto target=ctx;
        const bool ready=sync(target.Get(),false,[&](TfEditCookie ec){
            return f.locate(target.Get(),ec,true)&&(chat||f.chat)?S_OK:S_FALSE;
        });
        canChat=ready&&equal(ctx.Get(),target.Get());
        if(!canChat||!panel.entry(f.hwnd,f.area,f.fallback))panel.hide();
        else{bound=GetFocus();host=f.hwnd;}
    }
    // Ignore a drag in progress. Once the range settles, a bounded local
    // read can offer a definition or a single edit. Nothing is saved here.
    void moved(ITfContext* c,TfEditCookie ec){
        Frame f;
        if(!f.locate(c,ec,false,true,false)){reset();return;}
        canChat=f.chat;
        if(f.selected){
            if(selection&&f.samePosition(ec,position.Get()))return;
            reset();selection=true;position=f.caret;host=f.hwnd;bound=GetFocus();
            if(!panel.later(host,Preview,220))reset();
        }else if(selection||!f.samePosition(ec,position.Get())){
            reset();
        }
    }
    void revealDraft(){
        if(!pendingChoices.empty()){choices.swap(pendingChoices);pendingChoices.clear();index=0;}
    }
    bool draftSite(ITfContext* c,TfEditCookie ec,Frame& f){
        // Typing inside the panel does not move the host caret. Recheck
        // permissions and position, but only ask for layout after a change.
        if(!equal(c,composer.Get())||!focused(c)||!f.locate(c,ec,true,false,false)||
           f.hwnd!=host||!f.samePosition(ec,position.Get()))return false;
        if(std::exchange(layoutDue,false)&&f.place(ec,true))anchor=f.area;
        return equal(c,composer.Get())&&focused(c);
    }
    void settleDraft(bool checkOnly=false){
        if(!composer)return;
        auto target=composer;
        if(!active||!equal(target.Get(),ctx.Get())||!panel.visible()||!focused(target.Get())){reset();return;}
        Frame f;
        bool busy=false;
        const bool valid=sync(target.Get(),false,[&](TfEditCookie ec){
            return draftSite(target.Get(),ec,f)?S_OK:S_FALSE;
        },&busy);
        if(!composer||!equal(target.Get(),composer.Get()))return;
        if(!valid){
            if(!busy||!focused(target.Get())||settleRetries++>=2||!panel.later(host,SettleChat,60))reset();
            return;
        }
        settleRetries=0;
        if(checkOnly||!warning.empty()||(!coldDraft&&pendingChoices.empty()))return;
        if(coldDraft){renderDraft();return;}
        revealDraft();draw();
    }
    void renderDraft(bool forms=false){
        Text id=forms && !choices.empty()?choices[index].id:L"";
        pendingChoices.clear();settleRetries=0;
        coldDraft=typing.loading();
        if(draft.empty()||!typing.ready())choices.clear();
        else choices=data().engine.lookup({L"draft",draft,id});
        expanded=!id.empty();index=0;
        if(!forms&&!choices.empty()){
            const auto& t=choices.front();
            if(t.query.size()<=3&&!t.space&&t.source!=L"语法"&&t.source!=L"查词"&&
               t.source!=L"中文"&&t.text!=t.query)pendingChoices.swap(choices);
        }
        if(choices.empty()){
            Choice raw{};raw.text=draft.empty()?L"试试 mit huoche":draft;
            raw.meaning=draft.empty()?L"打出线索，点选德语":L"保留原文";raw.label=L"空格继续输入";
            raw.why=pendingChoices.empty()?L"写进输入框，不会发送":L"稍停看候选，点选保留原文";
            if(!pendingChoices.empty()){raw.query=raw.text;raw.meaning.clear();raw.label=L"继续输入";}
            choices.push_back(std::move(raw));
        }
        draw();
    }
    bool focused(ITfContext* c)const{
        HWND focus=GetFocus();
        if(!manager || !focus || (composer && focus!=inputWindow))return false;
        ComPtr<ITfDocumentMgr> doc;
        ComPtr<ITfContext> top;
        return manager->GetFocus(&doc)==S_OK && doc && doc->GetTop(&top)==S_OK && equal(c,top.Get());
    }
    bool composeValue(const Choice& item,Text& value)const{
        const size_t n=item.query.size()+item.back;
        if(n>draft.size()||!draft.ends_with(item.query))return false;
        value=item.id.empty()&&item.source!=L"语法"?draft:draft.substr(0,draft.size()-n)+item.text;
        return true;
    }
    void back(){
        if(!parts.empty()&&parts.back().end==draft.size()){
            draft=std::move(parts.back().prior);parts.pop_back();
        }else if(!draft.empty())draft.pop_back();
    }
    void localKey(WPARAM k,LPARAM lp){
        if(!warning.empty()){
            if(k==VK_BACK){warning.clear();renderDraft();}
            return;
        }
        if(k==VK_UP || k==VK_DOWN){
            index=(index+(k==VK_UP?-1:1)+(int)choices.size())%(int)choices.size();draw();return;
        }
        if(k==VK_RIGHT||(k==VK_SPACE&&index==0&&choices[0].space)){
            const auto& t=choices[index];Text next;
            if(!composeValue(t,next)||next==draft||(t.id.empty()&&t.source!=L"语法"))return;
            if(next.size()>=96||parts.size()>=12){warning=L"请先写入这段 · 退格返回";draw();return;}
            next+=L' ';
            parts.push_back({t.id,t.form,std::move(draft),next.size()});
            draft=std::move(next);
        }else if(k==VK_BACK)back();
        else{
            BYTE state[256]{};wchar_t ch[4]{};
            if(draft.size()>=96)warning=L"已到 96 字符上限 · 退格后再编辑";
            else if(!GetKeyboardState(state) || ToUnicode((UINT)k,k==VK_PACKET?0:(UINT)((lp>>16)&255),state,ch,4,4)!=1 ||
                    ch[0]<32 || ch[0]==127 || IS_HIGH_SURROGATE(ch[0]) || IS_LOW_SURROGATE(ch[0]))
                warning=L"这个键未输入 · 退格继续";
            if(!warning.empty()){draw();return;}
            draft+=ch[0];
        }
        renderDraft();
    }
    // No GetText, clipboard, simulated input or selection replacement on this path.
    bool compose(ITfContext* c,WPARAM k,LPARAM lp,bool test,int picked=-1){
        if(!c || !active || !client || editing)return false;
        if(!focused(c)){const bool pending=!!composer;reset();return pending && !test;}
        if(!composer){
            Frame f;
            if(!bound||bound!=GetFocus()||!sync(c,false,[&](TfEditCookie ec){
                return f.locate(c,ec,true)&&(chat||f.chat)&&f.hwnd==host?S_OK:S_FALSE;
            }))return false;
            if(test)return true;
            reset();remember=true;composer=c;inputWindow=GetFocus();position=f.caret;host=f.hwnd;anchor=f.area;
            renderDraft();return panel.visible();
        }
        if(k==VK_SHIFT||k==VK_CONTROL||k==VK_CAPITAL||(k>=VK_F1&&k<=VK_F24))return false;
        // Only keyboard events can be shortcuts. A pointer release is bound
        // to the pressed cell and still has to pass the edit-session checks.
        if(picked==-1&&(down(VK_MENU)||down(VK_LWIN)||down(VK_RWIN))){
            reset();return false;
        }
        if(!equal(c,composer.Get()) || !panel.visible()){reset();return false;}
        if(test)return true;
        if(k==VK_ESCAPE){reset();return true;}
        if(!warning.empty()){localKey(k,lp);return true;}
        if(picked==ToggleStudy){remember=!remember;draw();return true;}
        if(k==VK_RETURN || (k==VK_TAB&&draft.empty()))return true;
        if(picked==-1&&down(VK_CONTROL)){
            // Keep the clipboard outside this service. A refused paste does
            // not invalidate the draft or swallow the next ordinary letter.
            if(k=='V'&&index>=0&&index<(int)choices.size()){
                choices[index].why=choices[index].tip=L"面板不粘贴 · 可直接继续打字";
                draw();
            }
            return true;
        }
        // A keyboard choice always uses the real list. Mouse acceptance uses
        // the displayed item, including a user's deliberate literal pick.
        if(picked==-1&&(k==VK_TAB||k==VK_UP||k==VK_DOWN||k==VK_RIGHT))revealDraft();
        if(picked>=0 && picked<(int)choices.size())index=picked;
        const bool insert=k==VK_TAB && !draft.empty()&&picked!=Forms;
        Frame f;
        bool refused=false,busy=false;
        Text savedId,surface;
        std::vector<Part> saved;
        auto ok=sync(c,insert,[&](TfEditCookie ec)->HRESULT{
            if(!draftSite(c,ec,f))return S_FALSE;
            if(!insert)return S_OK;
            const auto item=choices[index];
            Text value;if(!composeValue(item,value))return S_FALSE;
            if(picked==-1&&item.source==L"接写")value=draft;
            const bool confirmed=!parts.empty()&&draft.size()==parts.back().end;
            if(confirmed&&!value.empty()&&value.back()==L' ')value.pop_back();
            if(picked==KeepOriginal){
                value=draft;
                for(auto it=parts.rbegin();it!=parts.rend();++it)
                    if(it->end<=value.size())value=it->prior+L" "+value.substr(it->end);
            }
            if(!f.insert(c,ec,value)){refused=true;return S_FALSE;}
            if(remember&&!down(VK_SHIFT)&&picked!=KeepOriginal){
                if(!item.id.empty()&&value!=draft&&picked!=KeepOriginal){savedId=item.id;surface=item.form;}
                saved=std::move(parts);
            }
            return S_OK;
        },&busy);
        if((refused || busy) && composer && focused(c)){
            if(!insert)localKey(k,lp);
            if(composer){choices[index].why=insert?L"未写入 · 点选重试":L"草稿暂存";draw();}
            return true;
        }
        if(!ok||insert||!composer){
            reset();
            if(ok){for(const auto& p:saved)record(p.id,p.form);record(savedId,surface);}
            return true;
        }
        if(picked==Forms)renderDraft(!expanded);else localKey(k,lp);
        return true;
    }
    // Read-only by construction. Never route a dictionary click through the
    // chat Tab path. No book access, host text replacement or external process.
    void inspect(int command){
        const int row=command<=ReadTile?ReadTile-command:index;
        const bool inChat=!!composer;
        const HWND expected=inChat?inputWindow:bound;
        auto target=ctx;
        if(!panel.visible()||row<0||row>=(int)choices.size()||!warning.empty())return;
        if(!canHandle(target.Get())||!expected||expected!=GetFocus()){reset();return;}
        Frame f;
        bool busy=false;
        const bool valid=sync(target.Get(),false,[&](TfEditCookie ec){
            if(inChat)return draftSite(target.Get(),ec,f)?S_OK:S_FALSE;
            if(!f.read(target.Get(),ec,selection)||selection!=bool(f.selected)||stamp!=fingerprint(f.left,f.right))return S_FALSE;
            return f.hwnd==host&&f.samePosition(ec,position.Get())?S_OK:S_FALSE;
        },&busy);
        if(inChat&&busy&&composer&&focused(target.Get()))return;
        if(!valid||!equal(target.Get(),ctx.Get())||GetFocus()!=expected||inChat!=bool(composer)||row>=(int)choices.size()){
            reset();return;
        }
        if(!inChat)anchor=f.area;
        if(command==NextReading){
            if(cards.size()>1){card=(card+1)%int(cards.size());draw(false,true);}
            return;
        }
        if(!cards.empty()&&row==index){draw();return;}
        index=row;card=0;
        const auto& item=choices[row];
        const auto word=entryWord(item);
        if(word.empty())return;
        cards=reader.find(word,item.id);
        if(cards.empty()&&item.source==L"词典"&&item.query!=word)cards=reader.find(item.query);
        if(cards.empty()){
            auto hit=localMatch(word);
            if(hit.mask&&hit.head!=word)cards=reader.find(hit.head);
        }
        if(cards.empty()){
            const bool known=!item.id.empty()&&!item.meaning.empty();
            cards.push_back({word,known?item.label:L"查词",{},known?item.meaning:L"离线词典暂未收录这个词的释义。",{},{},L"Wortspur"});
        }
        draw(false,true);
    }
    bool action(int command,bool boundary=false){
        if(!canHandle(ctx.Get()))return false;
        if(bound!=GetFocus()){reset();return false;}
        ComPtr<ITfContext> target=ctx;
        bool wrote=false,handled=false;
        Text savedId,surface;
        if(command>=0&&command<(int)choices.size()&&choices[command].source==L"词典"){
            inspect(ReadTile-command);return true;
        }
        const bool ok=sync(target.Get(),command>=-1,[&](TfEditCookie ec)->HRESULT {
            if(!equal(target.Get(),ctx.Get())||!active||bound!=GetFocus())return E_ABORT;
            Frame f;
            if(!f.read(target.Get(),ec,selection))return S_FALSE;
            if(selection!=bool(f.selected) || !f.samePosition(ec,position.Get())){reset();return S_FALSE;}
            if(command==Preview){
                if(!selection||host!=f.hwnd)return S_FALSE;
                lookup(f,ec,{},true);handled=!choices.empty();return S_OK;
            }
            const auto sig=fingerprint(f.left,f.right);
            if(command!=-1 && (stamp!=sig || choices.empty() || command>=(int)choices.size() || f.hwnd!=host)){
                reset();return S_FALSE;
            }
            if(command==-3){anchor=f.area;draw();return S_OK;}
            if(command==-2){
                auto id=expanded?Text():choices[index].id;
                lookup(f,ec,id,true);
                handled=true;
                return S_OK;
            }
            if(command==-1){
                if(!undo.matches(f)){reset();return S_FALSE;}
                auto saved=std::move(undo);
                reset();
                wrote=f.replace(target.Get(),ec,saved.inserted,saved.original);
                if(wrote)savedId=saved.id;
            } else {
                Choice x=choices[command];
                if(boundary){
                    if(!x.space||!f.right.empty()||selection||index!=0||expanded)return S_FALSE;
                    x.text+=L' ';
                }
                const size_t count=x.query.size()+x.back;
                if(!f.left.ends_with(x.query)||count>f.left.size()){reset();return S_FALSE;}
                const Text before=f.left.substr(f.left.size()-count);
                Text next=f.left.substr(0,f.left.size()-count)+x.text;
                if(next.size()>96)next.erase(0,next.size()-96);
                reset();
                if(before==x.text){
                    if(x.source==L"查词"){savedId=x.id;surface=x.form;}
                    handled=true;return S_OK;
                }
                wrote=f.replace(target.Get(),ec,before,x.text);
                if(wrote){
                    savedId=x.id;surface=x.form;
                    position=f.caret;bound=GetFocus();
                    undo={x.id,before,x.text,fingerprint(next,f.right),next.size(),boundary||x.source==L"接写"};
                }
            }
            return wrote?S_OK:S_FALSE;
        });
        if(ok){
            if(!record(savedId,surface,command==Revert)&&wrote)undo.id.clear();
        }
        else reset();
        return wrote||handled;
    }
    static bool down(int key){return GetKeyState(key)<0;}
    bool wants(ITfContext *c,WPARAM key){
        // Some controls create their document after activation, before the first printable key.
        if(active && c && !ctx && !editing)current();
        if(active&&ctx)typing.warm();
        if(chat&&!composer){
            // A host may create its edit document only after initial focus.
            // Neither read its preceding text nor consume the arriving key.
            if(!panel.launcher())offerChat();
            return false;
        }
        if(!canHandle(c) || down(VK_MENU)||down(VK_SHIFT)||down(VK_LWIN)||down(VK_RWIN))return false;
        if(down(VK_CONTROL))return key=='Z' && !undo.inserted.empty();
        if(key==VK_BACK&&undo.boundary&&!undo.inserted.empty())return true;
        if(!choices.empty() && !IsWindowVisible(host)){close();return false;}
        if(selection||(!choices.empty()&&(choices[0].source==L"接写"||(choices[0].source==L"语法"&&choices[0].id.empty()))))
            return key==VK_ESCAPE&&panel.visible();
        if(!panel.visible()){
            if(key==VK_ESCAPE)close();
            return false;
        }
        return !choices.empty()&&(key==VK_TAB||key==VK_UP||key==VK_DOWN||key==VK_ESCAPE||
                 (key==VK_SPACE&&index==0&&!expanded&&choices[0].space));
    }
public:
    Service(){
        panel.owner=this;
        panel.pick=[](void *self,int i) noexcept{
            auto svc=static_cast<Service*>(self);svc->AddRef();
            try{
                if(i<=-10&&i>=-29){
                    const int row=-10-i;
                    if(row>=(int)svc->choices.size())throw 1;
                    svc->index=row;i=-2;
                }
                if(i==Cancel)svc->reset();
                else if(i==Lexicon||i==NextReading||i<=ReadTile)svc->inspect(i);
                else if(i==CheckChat)svc->chatEntry();
                else if(i==SettleChat)svc->settleDraft();
                else if(i==ReadyLookup)svc->readyLookup();
                else if(i==OpenChat){
                    auto c=svc->ctx;
                    if(!svc->panel.launcher()||!svc->compose(c.Get(),0,0,false))svc->reset();
                }
                else if(i==Preview&&(down(VK_LBUTTON)||svc->typing.loading()))svc->panel.later(svc->host,Preview,100);
                else if(i==Page && !svc->choices.empty()){
                    svc->index=(svc->index/3+1)*3;
                    if(svc->index>=(int)svc->choices.size())svc->index=0;
                    svc->draw();
                }
                else if(svc->composer){
                    auto target=svc->composer;
                    const bool stage=i<=Stage;
                    svc->compose(target.Get(),stage?VK_RIGHT:VK_TAB,0,false,stage?Stage-i:i);
                }
                else svc->action(i);
            }catch(...){svc->reset();}
            svc->Release();
        };
    }
    STDMETHODIMP QueryInterface(REFIID iid,void **obj)override{
        if(!obj)return E_POINTER;
        *obj=nullptr;
        if(iid==IID_IUnknown||iid==__uuidof(ITfTextInputProcessor)||iid==__uuidof(ITfTextInputProcessorEx))
            *obj=static_cast<ITfTextInputProcessorEx*>(this);
        else if(iid==__uuidof(ITfKeyEventSink))*obj=static_cast<ITfKeyEventSink*>(this);
        else if(iid==__uuidof(ITfThreadMgrEventSink))*obj=static_cast<ITfThreadMgrEventSink*>(this);
        else if(iid==__uuidof(ITfTextEditSink))*obj=static_cast<ITfTextEditSink*>(this);
        else if(iid==__uuidof(ITfTextLayoutSink))*obj=static_cast<ITfTextLayoutSink*>(this);
        else if(iid==__uuidof(ITfFunctionProvider))*obj=static_cast<ITfFunctionProvider*>(this);
        else if(iid==__uuidof(ITfFnGetPreferredTouchKeyboardLayout)||iid==__uuidof(ITfFunction))
            *obj=static_cast<ITfFnGetPreferredTouchKeyboardLayout*>(this);
        else if(iid==__uuidof(ITfThreadFocusSink))*obj=static_cast<ITfThreadFocusSink*>(this);
        if(!*obj)return E_NOINTERFACE;
        AddRef();return S_OK;
    }
    STDMETHODIMP_(ULONG) AddRef()override{return ++refs;}
    STDMETHODIMP_(ULONG) Release()override{auto n=--refs;if(!n)delete this;return n;}
    STDMETHODIMP Activate(ITfThreadMgr *m,TfClientId id)override{return ActivateEx(m,id,0);}
    STDMETHODIMP ActivateEx(ITfThreadMgr *m,TfClientId id,DWORD flags)override{
        if(!m||!id)return E_INVALIDARG;
        if(manager)return E_UNEXPECTED;
        if(flags&(TF_TMAE_SECUREMODE|TF_TMAE_UIELEMENTENABLEDONLY|TF_TMAE_CONSOLE))return S_OK;
        manager=m;client=id;
        auto hr=threadSink.set(m,static_cast<ITfThreadMgrEventSink*>(this));
        if(SUCCEEDED(hr))hr=focusSink.set(m,static_cast<ITfThreadFocusSink*>(this));
        ComPtr<ITfKeystrokeMgr> keys;
        if(SUCCEEDED(hr))hr=manager.As(&keys);
        if(SUCCEEDED(hr))hr=keys->AdviseKeyEventSink(id,this,TRUE);
        if(FAILED(hr)){Deactivate();return hr;}
        advised=true;
        if(SUCCEEDED(manager.As(&functions)) &&
           FAILED(functions->AdviseSingleSink(id,__uuidof(ITfFunctionProvider),static_cast<ITfFunctionProvider*>(this))))
            functions.Reset();
        active=true;
        if(chat)typing.warm();
        current();
        return S_OK;
    }
    STDMETHODIMP GetType(GUID* id)override{if(!id)return E_POINTER;*id=serviceId;return S_OK;}
    STDMETHODIMP GetDescription(BSTR* out)override{
        if(!out)return E_POINTER;
        *out=SysAllocString(title);return *out?S_OK:E_OUTOFMEMORY;
    }
    STDMETHODIMP GetDisplayName(BSTR *out)override{return GetDescription(out);}
    STDMETHODIMP GetFunction(REFGUID function,REFIID iid,IUnknown **out)override{
        if(!out)return E_POINTER;
        *out=nullptr;
        if(function!=GUID_NULL || iid!=__uuidof(ITfFnGetPreferredTouchKeyboardLayout))return E_NOINTERFACE;
        *out=static_cast<ITfFnGetPreferredTouchKeyboardLayout*>(this);AddRef();return S_OK;
    }
    STDMETHODIMP GetLayout(TKBLayoutType* type,WORD* layout)override{
        if(!type||!layout)return E_POINTER;
        *type=TKBLT_CLASSIC;*layout=0;return S_OK;
    }
    STDMETHODIMP Deactivate()override{
        active=false;
        if(functions)functions->UnadviseSingleSink(client,__uuidof(ITfFunctionProvider));
        functions.Reset();
        if(advised && manager){
            ComPtr<ITfKeystrokeMgr> keys;
            if(SUCCEEDED(manager.As(&keys)))keys->UnadviseKeyEventSink(client);
        }
        advised=false;observe(nullptr);threadSink.clear();focusSink.clear();
        manager.Reset();client=TF_CLIENTID_NULL;
        panel.destroy();
        try{typing.finish();}catch(...){}
        typing=TypingData{};
        return S_OK;
    }
    STDMETHODIMP OnEndEdit(ITfContext *c,TfEditCookie ec,ITfEditRecord *changes)override{
        if(composer){
            if(editing || !changes)return S_OK;
            ComPtr<IEnumTfRanges> ranges;ComPtr<ITfRange> one;ULONG count=0;BOOL moved=FALSE;
            if(!focused(c) || changes->GetSelectionStatus(&moved)!=S_OK ||
               FAILED(changes->GetTextAndPropertyUpdates(TF_GTP_INCL_TEXT,nullptr,0,&ranges)) ||
               (ranges && ranges->Next(1,&one,&count)==S_OK && count))reset();
            else if(moved){
                Frame f;
                if(!draftSite(c,ec,f))reset();
            }
            return S_OK;
        }
        // Chromium also sets TF_SS_TRANSITORY on ordinary readable text fields.
        // Only the Weixin path always excludes surrounding text. Frame validates other fields.
        if(chat){if(!editing)offerChat();return S_OK;}
        if(!canHandle(c))return S_OK;
        try{
            if(changes){
                ComPtr<IEnumTfRanges> edits;
                ComPtr<ITfRange> change;
                ULONG n=0;
                if(FAILED(changes->GetTextAndPropertyUpdates(TF_GTP_INCL_TEXT,nullptr,0,&edits))||!edits||
                   edits->Next(1,&change,&n)!=S_OK || !n){
                    BOOL moved=FALSE;
                    if(SUCCEEDED(changes->GetSelectionStatus(&moved))&&moved)this->moved(c,ec);
                    return S_OK;
                }
            }
            changed(c,ec);
        }catch(...){reset();}
        return S_OK;
    }
    STDMETHODIMP OnLayoutChange(ITfContext* c,TfLayoutCode code,ITfContextView*)override{
        if(composer&&code==TF_LC_CHANGE&&equal(c,composer.Get()))layoutDue=true;
        if(panel.launcher()&&code==TF_LC_CHANGE&&canHandle(c)){offerChat();return S_OK;}
        if(composer || (!waiting && !panel.visible()) || code!=TF_LC_CHANGE || !canHandle(c))return S_OK;
        try{
            ComPtr<Session> task;task.Attach(new Session);
            // A host may defer the read lock. Never capture stack variables or reuse a stale caret.
            task->work=[this,keep=ComPtr<ITfTextEditSink>(this),target=ctx,at=waiting?waiting:position](TfEditCookie ec){
                if(!canHandle(target.Get()))return S_OK;
                if(waiting && waiting.Get()==at.Get())changed(target.Get(),ec,at.Get());
                else if(position.Get()==at.Get() && panel.visible()){
                    Frame f;
                    if(!f.locate(target.Get(),ec,false,selection) || !f.samePosition(ec,at.Get()) || f.hwnd!=host)reset();
                    else if(!EqualRect(&anchor,&f.area)){anchor=f.area;draw(false,true);}
                }
                return S_OK;
            };
            HRESULT result=E_FAIL;
            if(FAILED(c->RequestEditSession(client,task.Get(),TF_ES_READ,&result)) || FAILED(result))reset();
        }catch(...){reset();}
        return S_OK;
    }
    STDMETHODIMP OnSetFocus(BOOL foreground)override{
        active=foreground&&manager;
        if(!active)reset();else if(!ctx)current();else offerChat();
        return S_OK;
    }
    STDMETHODIMP OnSetThreadFocus()override{active=manager!=nullptr;if(active)current();return S_OK;}
    STDMETHODIMP OnKillThreadFocus()override{active=false;reset();return S_OK;}
    STDMETHODIMP OnInitDocumentMgr(ITfDocumentMgr*)override{return S_OK;}
    STDMETHODIMP OnUninitDocumentMgr(ITfDocumentMgr*)override{return S_OK;}
    STDMETHODIMP OnSetFocus(ITfDocumentMgr* doc,ITfDocumentMgr* prior)override{
        observe(doc,equal(doc,prior));return S_OK;
    }
    STDMETHODIMP OnPushContext(ITfContext*)override{current();return S_OK;}
    STDMETHODIMP OnPopContext(ITfContext*)override{current();return S_OK;}
    STDMETHODIMP OnTestKeyDown(ITfContext *c,WPARAM key,LPARAM lp,BOOL *eat)override{
        if(!eat)return E_POINTER;
        try{*eat=composer?compose(c,key,lp,true):wants(c,key);}
        catch(...){*eat=FALSE;reset();}
        return S_OK;
    }
    STDMETHODIMP OnKeyDown(ITfContext *c,WPARAM key,LPARAM lp,BOOL *eat)override{
        if(!eat)return E_POINTER;
        *eat=FALSE;
        try{
            if(composer){*eat=compose(c,key,lp,false);return S_OK;}
            if(!wants(c,key))return S_OK;
            if(key==VK_TAB||key==VK_SPACE||key=='Z'||key==VK_BACK)
                *eat=action(key=='Z'||key==VK_BACK?Revert:index,key==VK_SPACE);
            else{
                *eat=TRUE;
                if(key==VK_ESCAPE)close();
                else {
                    index=(index+(key==VK_UP?-1:1)+(int)choices.size())%(int)choices.size();
                    draw();
                }
            }
        }catch(...){reset();}
        return S_OK;
    }
    STDMETHODIMP OnTestKeyUp(ITfContext*,WPARAM,LPARAM,BOOL *eat)override{if(!eat)return E_POINTER;*eat=FALSE;return S_OK;}
    STDMETHODIMP OnKeyUp(ITfContext *c,WPARAM k,LPARAM p,BOOL *eat)override{return OnTestKeyUp(c,k,p,eat);}
    STDMETHODIMP OnPreservedKey(ITfContext*,REFGUID,BOOL *eat)override{if(!eat)return E_POINTER;*eat=FALSE;return S_OK;}
};

class Factory final : public IClassFactory,public Count {
public:
    STDMETHODIMP QueryInterface(REFIID iid,void **obj)override{
        if(!obj)return E_POINTER;
        *obj=iid==IID_IUnknown||iid==IID_IClassFactory ?static_cast<IClassFactory*>(this):nullptr;
        if(!*obj)return E_NOINTERFACE;
        AddRef();return S_OK;
    }
    STDMETHODIMP_(ULONG) AddRef()override{return ++refs;}
    STDMETHODIMP_(ULONG) Release()override{auto n=--refs;if(!n)delete this;return n;}
    STDMETHODIMP CreateInstance(IUnknown *outer,REFIID iid,void **out)override{
        if(!out)return E_POINTER;
        *out=nullptr;
        if(outer)return CLASS_E_NOAGGREGATION;
        try{auto s=new Service;auto hr=s->QueryInterface(iid,out);s->Release();return hr;}catch(...){return E_OUTOFMEMORY;}
    }
    STDMETHODIMP LockServer(BOOL lock)override{if(lock)live++;else live--;return S_OK;}
};
}
extern "C" BOOL WINAPI DllMain(HINSTANCE instance,DWORD reason,LPVOID){
    if(reason==DLL_PROCESS_ATTACH)wort::module=instance;
    return TRUE;
}
STDAPI DllGetClassObject(REFCLSID clsid,REFIID iid,void **out){
    if(!out)return E_POINTER;
    *out=nullptr;
    if(clsid!=wort::serviceId)return CLASS_E_CLASSNOTAVAILABLE;
    auto f=new(std::nothrow) wort::Factory;
    if(!f)return E_OUTOFMEMORY;
    auto hr=f->QueryInterface(iid,out);f->Release();return hr;
}
STDAPI DllCanUnloadNow(){return wort::live==0?S_OK:S_FALSE;}
