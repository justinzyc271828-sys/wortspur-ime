#pragma once
#include "study.hpp"
#include <atomic>
#include <condition_variable>
#include <chrono>
#include <deque>
#include <mutex>

namespace wort {
// Tasks hold a reference to this module until the OS thread-pool callback
// returns. No task retains a TSF context, HWND, or pointer to the input service.
template<class F> bool inBackground(F fn){
    struct Task {
        HMODULE pin;
        F run;
        static void CALLBACK invoke(PTP_CALLBACK_INSTANCE instance,void* context) noexcept {
            std::unique_ptr<Task> task(static_cast<Task*>(context));
            FreeLibraryWhenCallbackReturns(instance,task->pin);
            try{task->run();}catch(...){}
        }
    };
    auto job=std::make_unique<Task>(Task{nullptr,std::move(fn)});
    if(!GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS,
                          reinterpret_cast<LPCWSTR>(&module),&job->pin))return false;
    auto raw=job.release();
    if(TrySubmitThreadpoolCallback(Task::invoke,raw,nullptr))return true;
    job.reset(raw);FreeLibrary(job->pin);return false;
}

// Each writer owns its own JS runtime and SQLite connection. Only one callback
// drains a given queue. The mutex is never held during JS, SQL or file access.
class LearningWriter : public std::enable_shared_from_this<LearningWriter>{
    struct Change { Text op,id,form; };
    const Text folder;
    std::unique_ptr<Study> disk;
    std::deque<Change> changes;
    mutable std::mutex guard;
    std::condition_variable completed;
    bool running=false;
    std::atomic<bool> failed{false};
    void drain()noexcept{
        for(;;){
            Change next;
            {
                std::lock_guard lock(guard);
                if(changes.empty()){running=false;completed.notify_all();return;}
                next=std::move(changes.front());changes.pop_front();
            }
            try{
                if(!disk)disk=std::make_unique<Study>(folder,true,1000);
                auto result=disk->update({next.op,next.id,next.form},false);
                if(result["busy"].yes())failed=true;
            }catch(...){failed=true;disk.reset();}
        }
    }
public:
    explicit LearningWriter(Text dir):folder(std::move(dir)){}
    bool idle()const{std::lock_guard lock(guard);return !running;}
    void finish(){
        std::unique_lock lock(guard);
        completed.wait_for(lock,std::chrono::milliseconds(100),[&]{return !running;});
    }
    bool trouble()const{return failed.load();}
    bool post(View op,Text id,Text form){
        std::lock_guard lock(guard);
        if(changes.size()>=128){failed=true;return false;}
        changes.push_back({Text(op),std::move(id),std::move(form)});
        if(running)return true;
        try{running=inBackground([keep=shared_from_this()]{keep->drain();});}
        catch(...){running=false;}
        if(!running){changes.clear();failed=true;}
        return running;
    }
};

class TypingData {
    struct Prepared {
        std::atomic<bool> ready{false};
        std::unique_ptr<Study> data;
    };
    std::shared_ptr<Prepared> preparing;
    std::shared_ptr<LearningWriter> writer;
    std::unique_ptr<Study> dictionary;
    Text folder;
    bool attempted=false;
    ULONGLONG retryAfter=0;
public:
    TypingData()=default;
    explicit TypingData(Text dir):folder(std::move(dir)),attempted(true){}
    bool idle()const{return !writer||writer->idle();}
    void warm()noexcept{
        if(dictionary||loading()||ready()||GetTickCount64()<retryAfter)return;
        if(attempted&&!retryAfter)return;
        retryAfter=GetTickCount64()+1500;
        attempted=true;
        try{
            folder=studyFolder();
            preparing=std::make_shared<Prepared>();
            if(!inBackground([job=preparing]{
                // In-memory dictionary only. Never open the book at focus time.
                try{job->data=std::make_unique<Study>(Text{});}catch(...){}
                job->ready.store(true,std::memory_order_release);
            }))preparing.reset();
        }catch(...){preparing.reset();}
    }
    bool loading()const{return preparing&&!preparing->ready.load(std::memory_order_acquire);}
    bool ready()const{return dictionary||(preparing&&!loading()&&preparing->data);}
    Study& data(){
        if(!dictionary){
            if(!attempted){folder=studyFolder();attempted=true;}
            if(ready())dictionary=std::move(preparing->data);
            // A failed or late worker must never trigger a second synchronous
            // initialization on the host thread. A later input retries warm().
            else if(retryAfter)throw std::runtime_error("Waiting for dictionary");
            preparing.reset();
            if(!dictionary)dictionary=std::make_unique<Study>(Text{});
        }
        return *dictionary;
    }
    bool temporary()const{return folder.empty();}
    bool missed()const{return writer&&writer->trouble();}
    void finish(){if(writer)writer->finish();}
    bool update(std::initializer_list<View> args){
        const auto first=args.begin();
        if(args.size()<2)return false;
        // Before the engine is ready an observed spelling cannot be validated.
        // Never buffer unknown user text or stall the host to count it.
        if(*first==L"typed"&&retryAfter&&!ready())return false;
        Study& local=data();
        if(folder.empty())return local.update(args)["dirty"].yes();
        const bool typed=*first==L"typed";
        if(typed&&args.size()!=4)return false;
        Text id=typed?
            local.engine.call({L"target",L"typed",first[1],first[2],first[3]})["id"].str():Text(first[1]);
        if(id.empty())return false;
        // Queue only the stable sense and a canonical quiz form. The composing
        // field, prefix, selection and the user's answer never leave this stack.
        Text form;
        if(*first==L"help"&&args.size()==3&&!first[2].empty())
            form=local.engine.call({L"quizForm",id,first[2]}).str();
        if(!writer)writer=std::make_shared<LearningWriter>(folder);
        return writer->post(typed?View(L"observed"):*first,std::move(id),std::move(form));
    }
};
}
