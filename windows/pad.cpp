#include "study.hpp"
#include "profile.hpp"
#include "desk.hpp"
#include "goldendict.hpp"
#include "reader.hpp"
#include <commctrl.h>
#include <commdlg.h>
#pragma comment(lib,"comdlg32.lib")
using namespace wort;
namespace {
constexpr int draft=201,answer=403,search=305;
bool down(int key){return GetKeyState(key)<0;}
class Pad : public Desk {
public:
    bool test;
    Study data;
    explicit Pad(bool test):test(test),data(test?Text():studyFolder()){}
    Spelling spelling;
    bool quiet=false,all=false,hidden=false,finished=false,assisted=false;
    Text old,inserted,undoId,cleared,saved;
    static constexpr wchar_t sample[]=L"Ich fahre mit huoche";
    std::vector<BookRow> book;
    bool searching=false,last=false;
    Reader reader;
    Readings notes;
    size_t note=0;
    int returnTo=0;
    DWORD mark=0,start=0,end=0;
    void focus(int id){if(!test)SetFocus(ctrl(id));}
    void replace(int id,const Text& s){SendMessageW(ctrl(id),EM_REPLACESEL,TRUE,(LPARAM)s.c_str());}
    void paintRows(){
        const bool active=!rows.empty()&&!hidden;
        const bool canReview=!saved.empty()&&rows.empty();
        for(int i=0;i<3;i++){
            const int p=index/3*3+i;
            show(221+i,active&&p<(int)rows.size());
            if(active&&p<(int)rows.size()){
                const auto& t=rows[p];
                say(221+i,t.text+L"  "+t.meaning+L"  "+t.label);
                InvalidateRect(ctrl(221+i),nullptr,FALSE);
            }
        }
        const bool empty=GetWindowTextLengthW(ctrl(draft))==0;
        show(224,active&&rows.size()>3);show(227,canReview||empty);
        say(227,empty?L"试试例句":L"回想这个词");
        const bool forms=active&&!rows[index].id.empty()&&!rows[index].id.starts_with(L"x:")&&rows[index].form==rows[index].text;
        show(218,active?(all||forms):!empty&&!canReview);
        say(226,hidden?L"先尝试拼写，再点「看提示」。":!active?L"选中一个词看释义，选中短句检查语法。":
            rows[index].source==L"语法"?L"点选才会修改，继续写就保留原文。":forms?L"点候选填入句子，点「词形」看其他用法。":L"点候选填入句子，继续输入可保留原文。");
        if(active){
            const auto& t=rows[index];
            say(217,t.tip+(rows.size()>1?L"     "+std::to_wstring(index+1)+L" / "+std::to_wstring(rows.size()):L""));
            say(218,all?L"返回":L"词形");
            say(225,t.why);
        }else if(!canReview){
            say(218,hidden?L"看提示":L"查词");
            say(217,hidden?L"先自己拼":L"输入拼音、英语或中文，查看德语候选。");
            say(225,data.transient?L"临时模式 · 词本不会保存":L"正文只在当前窗口，关闭前请复制。选用的词会收进本机单词本。");
        }
    }
    void refresh(bool expand=false,bool reveal=false,bool observe=false){
        if(quiet||page!=0)return;
        DWORD a=0,b=0;
        SendMessageW(ctrl(draft),EM_GETSEL,(WPARAM)&a,(LPARAM)&b);
        auto s=value(ctrl(draft));
        if(a!=start||b!=end)expand=false;
        start=a;end=b;
        const Text id=expand&&!rows.empty()?rows[index].id:L"";
        rows.clear();saved.clear();
        if(a<=b&&b<=s.size()&&(a==b||reveal)){
            const DWORD n=(std::min)(b,96ul);
            if(observe&&a==b)spelling.feed(data,View(s).substr(a-n,n),View(s).substr(a));
            rows=data.engine.at(View(s).substr(b-n,n),View(s).substr(b,14),b-a,expand||reveal,id);
        }
        index=0;all=expand;
        hidden=!rows.empty()&&!reveal&&IsDlgButtonChecked(w,110)==BST_CHECKED;
        paintRows();
        if(reveal&&rows.empty())say(217,b-a>72?L"请缩短选区，最多 72 个字符。":L"没有找到合适的词义或修改建议。");
    }
    void choose(int i){
        if(hidden){hidden=false;paintRows();return;}
        if(i<0||i>=(int)rows.size())return;
        Choice item=rows[i];
        auto s=value(ctrl(draft));
        DWORD a=0,b=0;SendMessageW(ctrl(draft),EM_GETSEL,(WPARAM)&a,(LPARAM)&b);
        auto n=(DWORD)item.query.size()+item.back;
        if(a!=start||b!=end||b<n||b>s.size()||(a!=b&&b-a!=n)||!View(s).substr(0,b).ends_with(item.query)){refresh();return;}
        clearUndo();
        mark=b-n;old=s.substr(mark,n);
        const bool changed=old!=item.text;
        if(changed){
            inserted=item.text;
            quiet=true;SendMessageW(ctrl(draft),EM_SETSEL,mark,b);replace(draft,inserted);quiet=false;
            if(value(ctrl(draft))!=s.replace(mark,n,inserted)){clearUndo();refresh();return;}
            undoId=item.id;enable(215,true);
        }
        spelling={};rows.clear();hidden=false;focus(draft);
        if(!changed&&item.source!=L"查词"){paintRows();return;}
        if(item.id.empty()){
            paintRows();say(217,item.label==L"语序建议"?L"已调整语序":L"已按建议修改");say(225,item.why);return;
        }
        auto result=data.update({L"help",item.id,item.form});
        if(result["dirty"].yes())saved=item.id;
        paintRows();
        say(217,saved.empty()?L"本次未保存 · "+item.tip:(data.transient?L"临时记录 · ":L"已记下 · ")+item.tip);
        say(225,item.why);
    }
    void clearUndo(){undoId.clear();inserted.clear();enable(215,false);}
    void revert(){
        const auto s=value(ctrl(draft));
        if(inserted.empty()||mark>s.size()||s.substr(mark,inserted.size())!=inserted)return;
        auto id=undoId;
        SendMessageW(ctrl(draft),EM_SETSEL,mark,mark+(DWORD)inserted.size());
        replace(draft,old);
        if(!id.empty())data.update({L"undo",id});
        clearUndo();refresh();focus(draft);
    }
    void clearDraft(){
        const auto s=value(ctrl(draft));
        if(s.empty()&&cleared.empty())return;
        const auto next=std::exchange(cleared,s);
        quiet=true;say(draft,next);quiet=false;
        SendMessageW(ctrl(draft),EM_SETSEL,next.size(),next.size());
        clearUndo();spelling={};say(219,cleared.empty()?L"清空":L"恢复");
        refresh();focus(draft);
    }
    void readEntry(){
        if(notes.empty()){
            const auto i=SendMessageW(ctrl(301),LB_GETCURSEL,0,0);
            if(i<0||i>=(LRESULT)entries.size())return;
            const auto& row=entries[i];
            auto head=View(row.lemma);
            if(head.starts_with(L"der ")||head.starts_with(L"die ")||head.starts_with(L"das "))head.remove_prefix(4);
            notes=reader.find(head,row.id);
            if(notes.empty()){say(302,L"当前只有简释，离线词典没有更多词义。");return;}
            note=0;
        }else note=(note+1)%notes.size();
        const auto& e=notes[note];
        say(311,e.title()+(e.hint.empty()?Text():L"    "+e.hint)+L"\r\n\r\n"+e.definition+
            (e.example.empty()?Text():L"\r\n\r\n"+e.example)+(e.translation.empty()?Text():L"\r\n"+e.translation));
        say(302,(e.kind==L"搭配"?L"常用搭配     ":L"离线释义     ")+e.credit+(notes.size()>1?L"     "+std::to_wstring(note+1)+L" / "+std::to_wstring(notes.size()):Text()));
        show(301,false);show(311,true);show(310,false);
        show(304,true);say(304,L"返回");
        show(303,notes.size()>1);say(303,L"下一义");
    }
    void list(bool reload=true,bool dictionary=false){
        notes.clear();show(311,false);
        if(reload){
            data.refresh();book.clear();
            auto items=data.engine.call({L"list"})["items"];
            const auto count=items["length"].number();
            book.reserve(count);
            for(int i=0;i<count;i++){
                auto e=items.at(i);
                book.push_back({e["id"].str(),e["lemma"].str(),e["meaning"].str(),e["tip"].str(),
                    e["help"].number(),e["typed"].number(),e["hits"].number(),e["late"].number(),e["dueNow"].yes()});
            }
        }
        const auto total=book.size();
        const auto term=value(ctrl(search));
        searching=dictionary&&!term.empty();
        int due=0;
        entries.clear();
        SendMessageW(ctrl(301),WM_SETREDRAW,FALSE,0);
        SendMessageW(ctrl(301),LB_RESETCONTENT,0,0);
        if(searching){
            auto hits=data.engine.call({L"selection",term})["items"];
            for(int i=0;i<hits["length"].number();i++){
                auto e=hits.at(i);auto id=e["id"].str();
                if(e["source"].str()==L"语法"||e["source"].str().starts_with(L"近似")||
                   std::any_of(entries.begin(),entries.end(),[&](const auto& x){return x.id==id;}))continue;
                entries.push_back({id,e["lemma"].str(),e["meaning"].str(),e["tip"].str()});
            }
            if(entries.empty()&&headword(term)){
                auto items=reader.find(term);
                if(items.empty()&&!test){
                    const auto extra=localMatch(term);
                    if(extra.mask&&extra.head!=term)items=reader.find(extra.head);
                }
                if(!items.empty()){
                    auto& e=items[0];
                    auto hint=e.hint.empty()?e.definition:e.hint;
                    entries.push_back({{},e.head,hint,e.head+L" · "+hint});
                }
            }
        }else for(const auto& e:book){
            due+=e.due;
            if((filter==1&&!e.due)||(filter==2&&e.typed))continue;
            if(term.empty()||FindNLSStringEx(L"de-DE",FIND_FROMSTART|NORM_IGNORECASE,e.tip.c_str(),-1,
                                            term.c_str(),-1,nullptr,nullptr,nullptr,0)>=0)entries.push_back(e);
        }
        if(!searching&&!filter&&entries.empty()&&!term.empty()){list(false,true);return;}
        SendMessageW(ctrl(301),LB_INITSTORAGE,entries.size(),entries.size()*128);
        for(const auto& e:entries){
            auto name=e.accessible();
            SendMessageW(ctrl(301),LB_ADDSTRING,0,(LPARAM)name.c_str());
        }
        const bool any=!entries.empty();
        if(any)SendMessageW(ctrl(301),LB_SETCURSEL,0,0);
        SendMessageW(ctrl(301),WM_SETREDRAW,TRUE,0);
        show(301,any);show(303,any||(!searching&&!term.empty()));show(304,searching||any);
        for(int i=306;i<=309;i++)show(i,!searching);
        enable(309,any&&!searching);
        say(304,searching?L"返回词本":L"移除");
        const bool onlyReading=searching&&any&&entries.front().id.empty();
        show(310,any&&!onlyReading);
        say(303,onlyReading?L"释义":searching?L"记入词本":!any&&!term.empty()?L"查词":L"回想选中词");
        Text summary=std::to_wstring(total)+L" 个词     "+std::to_wstring(due)+L" 个待回想";
        if(searching)summary=onlyReading?L"离线词典     点「释义」展开":any?L"词典结果     点「记入词本」保存":L"词本与词典都没有匹配项";
        else if(filter||!term.empty())summary+=L"     显示 "+std::to_wstring(entries.size())+L" 个";
        if(data.transient)summary=L"临时模式     "+summary;
        say(302,summary);
        RedrawWindow(w,nullptr,nullptr,RDW_ERASE|RDW_INVALIDATE|RDW_ALLCHILDREN);
    }
    std::string csv()const{
        std::string out="\xef\xbb\xbfGerman,Chinese,Assisted,Typed,Correct,Delayed,Due\r\n";
        auto cell=[](const Text& s){
            Text value=L"\"";
            if(s.find_first_of(L"=+-@\r\n\t")==0)value+=L"'";
            for(auto c:s){if(c==L'"')value+=c;value+=c;}
            return utf8(value+L"\"");
        };
        for(const auto& e:entries)
            out+=cell(e.lemma)+","+cell(e.meaning)+","+std::to_string(e.help)+","+std::to_string(e.typed)+","+
                 std::to_string(e.hits)+","+std::to_string(e.late)+(e.due?",1\r\n":",0\r\n");
        return out;
    }
    void exportList(){
        if(entries.empty()||searching)return;
        wchar_t file[MAX_PATH]=L"Wortspur.csv";
        OPENFILENAMEW o{sizeof o};o.hwndOwner=w;o.lpstrFile=file;o.nMaxFile=MAX_PATH;
        o.lpstrFilter=L"CSV (*.csv)\0*.csv\0";o.lpstrDefExt=L"csv";o.lpstrTitle=L"导出当前列表";
        o.Flags=OFN_PATHMUSTEXIST|OFN_OVERWRITEPROMPT|OFN_NOCHANGEDIR;
        if(!GetSaveFileNameW(&o))return;
        const auto bytes=csv();DWORD count=0;
        AutoHandle f(CreateFileW(file,GENERIC_WRITE,0,nullptr,CREATE_ALWAYS,FILE_ATTRIBUTE_NORMAL,nullptr));
        if(!f||!WriteFile(f.h,bytes.data(),(DWORD)bytes.size(),&count,nullptr)||count!=bytes.size())
            MessageBoxW(w,L"导出失败，请检查保存位置和文件权限。",title,MB_OK|MB_ICONERROR);
        else say(302,L"已导出 "+std::to_wstring(entries.size())+L" 个词");
    }
    void quiz(View id={},bool next=false){
        data.refresh();
        auto q=data.engine.call({L"review",id,next?L"more":L"start"});
        if(q["complete"].yes()){showPage(returnTo);return;}
        bool empty=q["empty"].yes();
        const auto prompt=q["stale"].yes()?q["tip"].str():empty?L"还没有记下的词":q["prompt"].str();
        say(401,prompt);
        SendMessageW(ctrl(401),WM_SETFONT,(WPARAM)font(prompt.size()>39?Word:prompt.size()>30?Lead:Heading),TRUE);
        say(402,empty?L"去写作区选一个词，再试试。":q["task"].str());
        say(407,empty?L"回想":Text(q["due"].yes()?L"到期回想":L"提前练习")+L"     本轮还剩 "+std::to_wstring(q["remaining"].number()+1)+L" 题");
        say(409,L"");say(404,L"");say(answer,L"");say(406,L"核对");
        assisted=finished=wrong=false;
        for(int i:{211,212,213,214,403,405,406})enable(i,!empty);
        focus(empty?408:answer);
    }
    void check(bool peek){
        if(finished){if(last)showPage(returnTo);else quiz({},true);return;}
        if(!IsWindowEnabled(ctrl(answer)))return;
        auto s=value(ctrl(answer));
        if(!peek&&s.empty()){say(404,L"先试着写下答案，或点「看答案」。");focus(answer);return;}
        auto r=data.update({L"answer",s,(peek||assisted)?L"reveal":L"check"});
        if(r["busy"].yes()){say(404,L"词本正忙，已保留作答。请稍后再试。");return;}
        if(r["stale"].yes()){quiz();say(404,L"另一窗口更新了这个词，已换题。");return;}
        wrong=!r["ok"].yes()&&!r["alternative"].yes()&&!peek&&!assisted;
        const auto verdict=r["verdict"].str();
        say(409,r["alternative"].yes()?verdict:r["answer"].str()+L"      "+verdict);
        say(404,r["why"].str()+(r["retry"].str().empty()?L"":L"     "+r["retry"].str()));
        finished=true;last=!r["remaining"].number();
        for(int i:{211,212,213,214,403,405})enable(i,false);
        say(406,last?L"完成":L"下一题");focus(406);
    }
    void showPage(int n,View id={}){
        if(n==2&&page!=2)returnTo=page;
        page=n;
        for(int i:{110,201,215,216,217,218,219,221,222,223,224,225,226,227})show(i,n==0);
        for(int i=301;i<=311;i++)show(i,n==1);
        notes.clear();
        for(int i=401;i<=409;i++)show(i,n==2);
        for(int i=211;i<=214;i++){show(i,n!=1);enable(i,true);}
        layout();
        if(n==0){focus(draft);refresh();}
        if(n==1){list();focus(entries.empty()?search:301);}
        if(n==2)quiz(id);
    }
    void copy(){
        auto s=value(ctrl(draft));if(!s.size())return;
        DWORD a,b;
        SendMessageW(ctrl(draft),EM_GETSEL,(WPARAM)&a,(LPARAM)&b);
        SendMessageW(ctrl(draft),EM_SETSEL,0,-1);
        auto serial=GetClipboardSequenceNumber();
        SendMessageW(ctrl(draft),WM_COPY,0,0);
        SendMessageW(ctrl(draft),EM_SETSEL,a,b);
        say(225,serial==GetClipboardSequenceNumber()?L"复制失败，请重试。":L"已复制全文，可以粘贴到微信或浏览器。");
        focus(draft);
    }
    void settings(){
        TF_INPUTPROCESSORPROFILE info{};
        if(state(info)!=S_OK){
            MessageBoxW(w,L"此电脑尚未注册 Wortspur。可继续使用这个窗口。要使用系统输入法，请在安装包中查看 Windows 安装说明。",title,MB_OK);return;
        }
        const bool on=(info.dwFlags&TF_IPP_FLAG_ENABLED)!=0;
        if(MessageBoxW(w,on?L"从当前用户的输入法列表移除 Wortspur？词本会保留。":
           L"将 Wortspur 添加到当前用户的输入法列表？默认输入法保持不变。",title,MB_YESNO|MB_DEFBUTTON2)!=IDYES)return;
        const bool ok=setUserProfile(!on);
        MessageBoxW(w,!ok?L"无法确认状态，请在 Windows 语言设置中检查。":on?L"已移除。":L"已添加。用 Win + 空格切换到 Wortspur。",title,MB_OK);
    }

    void help(){
        TASKDIALOG_BUTTON tools[]={{120,L"系统输入法设置"},{IDCANCEL,L"关闭"}};
        TASKDIALOGCONFIG d{sizeof d};d.hwndParent=w;
        d.dwFlags=TDF_POSITION_RELATIVE_TO_WINDOW|TDF_ALLOW_DIALOG_CANCELLATION;
        d.pszWindowTitle=title;d.pszMainInstruction=L"先写句子，需要时再查";
        d.pszContent=L"点任务栏的输入法，选 Wortspur。写 Ich fahre mit huoche，点 dem Zug。「空格选」表示空格也能确认并分词，紧接着退格可以还原。\n\n"
            L"写 Ich möchte einen Termin yuyue，点 vereinbaren。词本会记住整组搭配，回想时只补缺少的部分。\n\n"
            L"选中 gefahren，点「释义」看例句，点「记下」收进词本。选中 mit dich 看修改建议。继续打字就保留原文。\n\n"
            L"微信点输入框旁的「德语」，试试 mit huoche。点「续写」留在面板，点候选写入草稿，点右上角的 × 取消。面板不发送消息。\n\n"
            L"在单词本搜索已学词。没有匹配时直接看词典结果。选用、手打和间隔答对分开记。写作窗口关闭前请复制正文。";
        d.pButtons=tools;d.cButtons=2;d.nDefaultButton=IDCANCEL;
        int button=0;
        if(SUCCEEDED(TaskDialogIndirect(&d,&button,nullptr,nullptr))&&button==120)settings();
    }
    void command(int id,int code){
        if(id==draft&&code==EN_CHANGE&&!quiet){
            if(!cleared.empty()){cleared.clear();say(219,L"清空");}
            clearUndo();refresh(false,false,true);
        }
        if(id==IDCANCEL&&!rows.empty()&&page==0){rows.clear();hidden=false;paintRows();}
        if(id>=101&&id<=103)showPage(id-101);
        if(id==110){refresh();focus(draft);}
        if(id==111)help();
        if(id>=211&&id<=214){
            int field=page==2?answer:draft;
            if(!IsWindowEnabled(ctrl(field)))return;
            replace(field,Text(1,(down(VK_SHIFT)?L"ÄÖÜẞ":L"äöüß")[id-211]));focus(field);
        }
        if(id==215)revert();
        if(id==216)copy();
        if(id==218){if(hidden){hidden=false;paintRows();}else refresh(!all&&!rows.empty(),true);focus(draft);}
        if(id==219)clearDraft();
        if(id>=221&&id<=223)choose(index/3*3+id-221);
        if(id==224&&!rows.empty()){index=((index/3+1)*3)%(int)rows.size();paintRows();focus(draft);}
        if(id==227){
            if(!saved.empty())showPage(2,saved);
            else if(value(ctrl(draft)).empty()){say(draft,sample);SendMessageW(ctrl(draft),EM_SETSEL,20,20);refresh();focus(draft);}
        }
        if(id==search&&code==EN_CHANGE&&page==1&&!quiet)list(false);
        if(id>=306&&id<=308){filter=id-306;list();}
        if(id==309)exportList();
        if(id==310){readEntry();return;}
        if(!notes.empty()&&(id==303||id==304)){
            if(id==303)readEntry();else list(false,searching);
            return;
        }
        if(id==303||id==304||(id==301&&code==LBN_DBLCLK)){
            if(id==304&&searching){say(search,L"");focus(search);return;}
            if(entries.empty()&&id==303&&!searching){list(false,true);return;}
            auto i=SendMessageW(ctrl(301),LB_GETCURSEL,0,0);
            if(i>=0&&i<(LRESULT)entries.size()){
                if(searching){
                    if(id==304)return;
                    if(entries[i].id.empty()){readEntry();return;}
                    auto r=data.update({L"help",entries[i].id,entries[i].lemma});
                    if(!r["dirty"].yes()){say(302,L"本次没有保存，请稍后再试。");return;}
                    quiet=true;say(search,entries[i].lemma);quiet=false;filter=0;
                    list();focus(301);return;
                }
                if(id==304){
                    if(MessageBoxW(w,L"移除选中的词及其回想记录？",title,MB_YESNO|MB_DEFBUTTON2)==IDYES){
                        auto result=data.update({L"forget",entries[i].id});list();
                        if(result["busy"].yes())say(302,L"词本正忙，本次没有移除。");
                    }
                }else showPage(2,entries[i].id);
            }
        }
        if(id==405||id==406)check(id==405);
        if(id==408)showPage(0);
    }
    bool key(HWND field,WPARAM k){
        if(down(VK_MENU))return false;
        if(down(VK_CONTROL)){
            if(k=='F'){if(page!=1)showPage(1);focus(search);SendMessageW(ctrl(search),EM_SETSEL,0,-1);return true;}
            if(field==ctrl(draft)){
                if(k=='Z'&&!inserted.empty()){revert();return true;}
            }
            return false;
        }
        if(field==ctrl(answer)&&k==VK_RETURN){check(false);return true;}
        if(page==1&&k==VK_ESCAPE&&!notes.empty()){list(false,searching);return true;}
        if(page==1&&k==VK_ESCAPE&&searching){say(search,L"");focus(search);return true;}
        if((field==ctrl(search)||field==ctrl(301))&&k==VK_RETURN){command(303,0);return true;}
        if(field==ctrl(search)&&k==VK_ESCAPE){say(search,L"");return true;}
        if(field!=ctrl(draft)||down(VK_SHIFT))return false;
        if(rows.empty())return false;
        if(k==VK_TAB){choose(index);return true;}
        if(k==VK_ESCAPE){rows.clear();hidden=false;paintRows();return true;}
        if(k==VK_UP||k==VK_DOWN){
            hidden=false;index=(index+(k==VK_UP?-1:1)+(int)rows.size())%(int)rows.size();paintRows();return true;
        }
        return false;
    }
    static LRESULT CALLBACK editProc(HWND h,UINT msg,WPARAM k,LPARAM l,UINT_PTR,DWORD_PTR ref){
        auto p=reinterpret_cast<Pad*>(ref);
        if(h==p->ctrl(answer)&&(msg==WM_PASTE||msg==WM_UNDO))p->assisted=true;
        auto result=DefSubclassProc(h,msg,k,l);
        if(msg==WM_SETFOCUS||msg==WM_KILLFOCUS)InvalidateRect(p->w,nullptr,FALSE);
        if(h==p->ctrl(draft)&&(msg==WM_LBUTTONUP||msg==WM_LBUTTONDBLCLK||(msg==WM_KEYUP&&(k==VK_LEFT||k==VK_RIGHT||k==VK_HOME||k==VK_END||k=='A')))){
            DWORD a=0,b=0;SendMessageW(h,EM_GETSEL,(WPARAM)&a,(LPARAM)&b);
            try{if(a!=p->start||b!=p->end)p->refresh(false,a!=b);}catch(...){p->rows.clear();}
        }
        return result;
    }
    static INT_PTR CALLBACK dialog(HWND h,UINT msg,WPARAM k,LPARAM l){
        try{
            auto p=reinterpret_cast<Pad*>(GetWindowLongPtrW(h,DWLP_USER));
            if(msg==WM_INITDIALOG){
                p=reinterpret_cast<Pad*>(l);p->w=h;
                SetWindowLongPtrW(h,DWLP_USER,l);
                SetPropW(h,noInput,reinterpret_cast<HANDLE>(1));
                SendMessageW(h,WM_SETICON,ICON_BIG,(LPARAM)LoadIconW(module,MAKEINTRESOURCEW(1)));
                p->setFonts();p->sizeWindow();
                for(int id:{draft,search,answer,301})SetWindowSubclass(p->ctrl(id),editProc,0,(DWORD_PTR)p);
                SendMessageW(p->ctrl(search),EM_SETCUEBANNER,TRUE,(LPARAM)L"搜索词本或查词");
                SendMessageW(p->ctrl(answer),EM_SETCUEBANNER,TRUE,(LPARAM)L"在这里写答案");
                SendMessageW(p->ctrl(answer),EM_SETLIMITTEXT,128,0);
                SendMessageW(p->ctrl(search),EM_SETLIMITTEXT,64,0);
                p->clearUndo();
                if(!p->data.engine.call({L"size"})["count"].number()){
                    p->quiet=true;p->say(draft,sample);p->quiet=false;
                    SendMessageW(p->ctrl(draft),EM_SETSEL,20,20);
                }
                p->showPage(0);return FALSE;
            }
            if(!p)return FALSE;
            switch(msg){
            case WM_GETMINMAXINFO:{
                auto minimum=p->frame(624,456);
                reinterpret_cast<MINMAXINFO*>(l)->ptMinTrackSize={minimum.right,minimum.bottom};
                return TRUE;
            }
            case WM_SIZE:if(k!=SIZE_MINIMIZED)p->layout();return TRUE;
            case WM_DPICHANGED:{
                RECT r=*(RECT*)l;
                p->setFonts();SetWindowPos(h,nullptr,r.left,r.top,r.right-r.left,r.bottom-r.top,SWP_NOZORDER|SWP_NOACTIVATE);
                p->layout();return TRUE;
            }
            case WM_SETTINGCHANGE:case WM_SYSCOLORCHANGE:p->ink=Ink();p->layout();return FALSE;
            case WM_ERASEBKGND:return TRUE;
            case WM_PAINT:{
                PAINTSTRUCT ps{};auto dc=BeginPaint(h,&ps);p->paint(dc);EndPaint(h,&ps);return TRUE;
            }
            case WM_PRINTCLIENT:p->paint((HDC)k);return TRUE;
            case WM_CTLCOLORDLG:case WM_CTLCOLORSTATIC:case WM_CTLCOLORBTN:case WM_CTLCOLOREDIT:case WM_CTLCOLORLISTBOX:
                return p->colors((HDC)k,GetDlgCtrlID((HWND)l));
            case WM_COMMAND:p->command(LOWORD(k),HIWORD(k));return TRUE;
            case WM_DRAWITEM:p->draw(reinterpret_cast<DRAWITEMSTRUCT*>(l));return TRUE;
            case WM_CLOSE:DestroyWindow(h);return TRUE;
            case WM_DESTROY:RemovePropW(h,noInput);PostQuitMessage(0);return TRUE;
            }
        }catch(...){return FALSE;}
        return FALSE;
    }
    int verify();
};
int Pad::verify(){
    if(rows.empty()||rows[0].text!=L"dem Zug")return 10;
    choose(0);
    if(value(ctrl(draft))!=L"Ich fahre mit dem Zug")return 11;
    revert();
    if(value(ctrl(draft))!=L"Ich fahre mit huoche")return 12;
    choose(0);showPage(1);
    if(entries.size()!=1)return 13;
    showPage(2,entries[0].id);
    if(value(ctrl(401)).find(L"火车")==Text::npos)return 14;
    say(answer,L"der Zug");check(false);
    if(!finished||value(ctrl(409)).find(L"首次答对")==Text::npos)return 15;
    showPage(0);
    if(value(ctrl(draft))!=L"Ich fahre mit dem Zug")return 16;
    say(draft,L"Ich fahre mit der Zug nach Berlin.");
    SendMessageW(ctrl(draft),EM_SETSEL,14,21);
    refresh(false,true);
    if(rows.empty()||rows[0].text!=L"dem Zug")return 17;
    choose(0);
    if(value(ctrl(draft))!=L"Ich fahre mit dem Zug nach Berlin.")return 18;
    revert();
    return value(ctrl(draft))==L"Ich fahre mit der Zug nach Berlin."?0:19;
}
}
int WINAPI wWinMain(HINSTANCE instance,HINSTANCE,LPWSTR command,int show){
    module=instance;
    const bool test=!wcscmp(command,L"--self-test");
    CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
    InitCommonControls();
    int rc=0;
    const View raw(command);
    if(raw==L"--check-dictionary"){
        bool ok=false;
        try{
            ok=LocalBooks{dictionaryBinding()}.verify()&&localHead(L"Schmetterling")&&
               !Reader{}.find(L"Streichhölzern").empty()&&!localHead(L"ich bin")&&!localHead(L"www.example")&&!localHead(L"--help");
        }catch(...){}
        CoUninitialize();return ok?0:3;
    }
    if(raw.starts_with(L"--dictionary ")){CoUninitialize();return 3;}
    try{
        Pad app(test);
        HWND w=CreateDialogParamW(instance,MAKEINTRESOURCEW(101),nullptr,Pad::dialog,(LPARAM)&app);
        if(!w)rc=9;
        else if(test){rc=app.verify();DestroyWindow(w);}
        else{
            ShowWindow(w,show);UpdateWindow(w);
            MSG msg{};
            while(GetMessageW(&msg,nullptr,0,0)>0){
                if(msg.message==WM_KEYDOWN && app.key(msg.hwnd,msg.wParam))continue;
                if(!IsDialogMessageW(w,&msg)){TranslateMessage(&msg);DispatchMessageW(&msg);}
            }
        }
    }catch(...){rc=8;}
    CoUninitialize();
    return rc;
}
