#pragma once
#include "types.hpp"
#include "engine.hpp"
#include <winsqlite/winsqlite3.h>
#pragma comment(lib,"winsqlite3.lib")
namespace wort {
inline Text utf16(const std::string& s){
    const int n=MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,s.data(),(int)s.size(),nullptr,0);
    Text out(n,L' ');
    if(n)MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,s.data(),(int)s.size(),out.data(),n);
    return out;
}
inline Text studyFolder(){
    if(GetEnvironmentVariableW(L"WORTSPUR_PRIVATE",nullptr,0))return {};
    PWSTR base=nullptr;
    if(FAILED(SHGetKnownFolderPath(FOLDERID_LocalAppData,0,nullptr,&base)))return {};
    Text dir=base;
    CoTaskMemFree(base);
    return dir+L"\\Wortspur";
}
inline std::string utf8(View s){
    int n=WideCharToMultiByte(CP_UTF8,WC_ERR_INVALID_CHARS,s.data(),(int)s.size(),nullptr,0,nullptr,nullptr);
    std::string result(n,0);
    if(n)WideCharToMultiByte(CP_UTF8,WC_ERR_INVALID_CHARS,s.data(),(int)s.size(),result.data(),n,nullptr,nullptr);
    return result;
}
// Use the Windows SQLite runtime. A transaction touches one sense, not the entire book.
// Keep the old JSON file intact. Only a newly initialized database imports it.
class Study {
    struct Statement {
        sqlite3_stmt* stmt=nullptr;
        Statement(sqlite3* db,const char* sql){
            if(sqlite3_prepare_v2(db,sql,-1,&stmt,nullptr)!=SQLITE_OK)throw 1;
        }
        Statement(const Statement&)=delete;
        ~Statement(){sqlite3_finalize(stmt);}
        void key(View id){
            if(sqlite3_bind_text16(stmt,1,id.data(),(int)(id.size()*2),SQLITE_TRANSIENT)!=SQLITE_OK)throw 1;
        }
        int next(){
            int rc=sqlite3_step(stmt);
            if(rc!=SQLITE_DONE&&rc!=SQLITE_ROW)throw rc;
            return rc;
        }
        std::string text(){
            const auto value=sqlite3_column_text(stmt,0);
            int n=sqlite3_column_bytes(stmt,0);
            if(!value||n<1||n>4096)throw 1;
            return {(const char*)value,(size_t)n};
        }
    };
    Text directory;
    const int busyMs;
    sqlite3* db=nullptr;
    bool ready=false;
    int revision=-1;
    void sql(const char* command){
        int rc=sqlite3_exec(db,command,nullptr,nullptr,nullptr);
        if(rc!=SQLITE_OK)throw rc;
    }
    int number(const char* command){
        Statement stmt(db,command);
        if(stmt.next()!=SQLITE_ROW)throw 1;
        return sqlite3_column_int(stmt.stmt,0);
    }
    void put(View id,const std::string& record){
        if(record.empty() || record.size()>4096)throw 1;
        const bool remove=record=="null";
        Statement statement(db,remove?"DELETE FROM words WHERE id=?1":
                  "INSERT OR REPLACE INTO words(id,payload) VALUES(?1,?2)");
        statement.key(id);
        if(!remove && sqlite3_bind_text(statement.stmt,2,record.data(),(int)record.size(),SQLITE_TRANSIENT)!=SQLITE_OK)throw 1;
        if(statement.next()!=SQLITE_DONE)throw 1;
    }
    void legacy(){
        const Text file=directory+L"\\study.json";
        AutoHandle source(CreateFileW(file.c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,
                           FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,nullptr));
        if(!source){
            if(GetLastError()==ERROR_FILE_NOT_FOUND)return;
            throw 1;
        }
        LARGE_INTEGER n{};DWORD bytes=0;
        if(!GetFileSizeEx(source.h,&n)||n.QuadPart<=0||n.QuadPart>1024*1024)throw 1;
        std::string raw((size_t)n.QuadPart,0);
        if(!ReadFile(source.h,raw.data(),(DWORD)raw.size(),&bytes,nullptr)||bytes!=raw.size()||
           !engine.call({L"load",utf16(raw)})["error"].str().empty())throw 1;
        auto rows=engine.call({L"records"});
        const int count=rows["length"].number();
        for(int i=0;i<count;i++){
            auto row=rows.at(i);
            put(row.at(0).str(),row.json());
        }
    }
    void connect(){
        if(ready)return;
        if(directory.empty())throw 1;
        if(!CreateDirectoryW(directory.c_str(),nullptr) && GetLastError()!=ERROR_ALREADY_EXISTS)throw 1;
        auto flags=GetFileAttributesW(directory.c_str());
        if(flags==INVALID_FILE_ATTRIBUTES || flags&FILE_ATTRIBUTE_REPARSE_POINT || !(flags&FILE_ATTRIBUTE_DIRECTORY))throw 1;
        const Text name=directory+L"\\study.sqlite3";
        const auto path=utf8(name);
        if(path.empty() || sqlite3_open_v2(path.c_str(),&db,SQLITE_OPEN_READWRITE|SQLITE_OPEN_CREATE|
            SQLITE_OPEN_PRIVATECACHE|SQLITE_OPEN_NOFOLLOW,nullptr)!=SQLITE_OK)throw 1;
        sqlite3_busy_timeout(db,busyMs);
        sql("PRAGMA trusted_schema=OFF;PRAGMA temp_store=MEMORY;");
        const int app=number("PRAGMA application_id");
        if(app!=0 && app!=0x57535031)throw 1;
        if(!app&&number("SELECT count(*) FROM sqlite_master")&&number("PRAGMA application_id")!=0x57535031)throw 1;
        // Two new writers can race on the first switch to WAL. SQLite may
        // fail that lock upgrade without running its normal busy handler.
        // Retry only this idempotent pre-transaction step, never a word edit.
        const auto until=GetTickCount64()+busyMs;
        for(unsigned delay=2;;delay=(std::min)(delay*2,24u)){
            const int rc=sqlite3_exec(db,"PRAGMA journal_mode=WAL",nullptr,nullptr,nullptr);
            if(rc==SQLITE_OK)break;
            if(rc!=SQLITE_BUSY||GetTickCount64()+delay>until)throw rc;
            Sleep(delay);
        }
        sql("PRAGMA synchronous=FULL;");
        if(!app){
            sql("BEGIN IMMEDIATE");
            if(!number("PRAGMA application_id")){
                if(number("SELECT count(*) FROM sqlite_master"))throw 1;
                sql("CREATE TABLE words(id TEXT PRIMARY KEY NOT NULL,payload TEXT NOT NULL) WITHOUT ROWID;");
                legacy();
                sql("PRAGMA application_id=0x57535031;PRAGMA user_version=1;");
            }
            sql("COMMIT");
        }
        if(number("PRAGMA user_version")!=1 || number("PRAGMA application_id")!=0x57535031)throw 1;
        ready=true;
    }
    bool reload(View key={}){
        Statement query(db,key.empty()?"SELECT payload FROM words":"SELECT payload FROM words WHERE id=?1");
        if(!key.empty())query.key(key);
        std::string rows="[";
        bool exists=false;
        while(query.next()==SQLITE_ROW){
            if(exists)rows+=',';
            rows+=query.text();exists=true;
            if(rows.size()>2*1024*1024-2)throw 1;
        }
        rows+=']';
        if(!engine.call({L"reload",utf16(rows),key})["error"].str().empty())throw 1;
        return exists;
    }
    void failed(){
        revision=-1;
        if(db)sqlite3_exec(db,"ROLLBACK",nullptr,nullptr,nullptr);
        if(!ready&&db){sqlite3_close_v2(db);db=nullptr;}
        transient=true;
    }
public:
    Engine engine;
    bool transient=false;
    Study():Study(studyFolder(),true){}
    explicit Study(const Text& dir,bool lazy=false,int busy=24):directory(dir),busyMs(busy){
        transient=dir.empty();
        if(!transient&&!lazy)refresh();
    }
    ~Study(){if(db)sqlite3_close_v2(db);}
    bool refresh(){
        if(directory.empty())return false;
        try{
            connect();
            const int current=number("PRAGMA data_version");
            if(current!=revision){reload();revision=current;}
            transient=false;
            return true;
        }
        catch(...){failed();return false;}
    }
    Value update(std::initializer_list<View> args,bool countBook=true){
        if(directory.empty())return engine.call(args);
        std::array<View,4> fields{};
        std::copy_n(args.begin(),(std::min)(args.size(),fields.size()),fields.begin());
        const auto id=engine.call({L"target",fields[0],fields[1],fields[2],fields[3]})["id"].str();
        if(id.empty())return engine.call({fields[0]==L"answer"?L"answer":L"noop"});
        try{
            connect();
            if((fields[0]==L"typed"||fields[0]==L"observed")&&!reload(id)){
                transient=false;return engine.call({L"noop"});
            }
            sql("BEGIN IMMEDIATE");
            reload(id);
            auto result=engine.call(args);
            if(result["dirty"].yes()){
                put(id,engine.call({L"record",id}).json());
                // This client may have read only the current card. Expose the
                // committed collection size, including another app's choices.
                if(countBook&&JS_SetPropertyStr(result.ctx,result.v,"count",JS_NewInt32(result.ctx,
                   number("SELECT count(*) FROM words")))<0)throw 1;
            }
            sql("COMMIT");
            transient=false;
            return result;
        }catch(...){
            failed();
            if(ready)try{reload(id);}catch(...){}
            return engine.call({L"busy",fields[0]});
        }
    }
};
inline size_t fingerprint(View left,View right){
    return std::hash<View>{}(left) ^ (std::hash<View>{}(right)<<1);
}
struct Spelling {
    size_t previous=0,rolling=0;
    unsigned typedLength=0,run=0;
    bool observation=false;
    template<class Store> void feed(Store& data,View s,View right){
        if(s.size()>96)s.remove_prefix(s.size()-96);
        right=right.substr(0,14);
        const bool contiguous=!s.empty() && observation &&
             fingerprint(s.substr(0,s.size()-1),right)==rolling;
        rolling=fingerprint(s.substr(s.size()>95?s.size()-95:0),right);
        previous=fingerprint(s,right);
        observation=true;
        if(!contiguous){
            // At a fresh caret accept a single initial letter after a boundary.
            // A complete pasted token must never count as incremental spelling.
            typedLength=(!s.empty()&&iswalpha(s.back())&&(s.size()==1||wcschr(L" \t\r\n([{",s[s.size()-2])))?1:0;
            run=typedLength;
            return;
        }
        auto before=run;
        run=(std::min)(run+1,96u);
        if(iswalpha(s.back()) || wcschr(L"ßäöüÄÖÜ-",s.back())){
            typedLength=(std::min)(typedLength+1,48u);
            return;
        }
        unsigned n=std::exchange(typedLength,0u);
        if(!n || n+1>s.size() || !wcschr(L" !?,;",s.back()))return;
        if(n+1<s.size() && !wcschr(L" \t\r\n([{",s[s.size()-n-2]))return;
        auto raw=s.substr(s.size()-1-n,n);
        auto prefix=s.substr(0,s.size()-n-1);
        data.update({L"typed",raw,prefix,right});
        // The same spelling check applies to two- and three-word vocabulary.
        // Count only a contiguous hand-typed span, never an inserted fragment.
        if(!raw.ends_with(L"en")||prefix.empty()||prefix.back()!=L' ')return;
        auto start=prefix.size()-1;
        for(int i=0;i<2&&start;i++){
            start=s.rfind(L' ',start-1)+1;
            const auto span=s.substr(start,s.size()-start-1);
            if(span.size()>before||span.size()>48||!iswupper(span[i==0?0:span.find(L' ')+1]))break;
            data.update({L"typed",span,s.substr(0,start),right});
            if(start)--start;
        }
    }
};
}
