#include "core.h"
#include <string.h>
static const unsigned char code[] = {
#include "bundle.inc"
};

void w_destroy(WCore *core) {
    if (core->ctx) {
        JS_UpdateStackTop(core->runtime);
        JS_FreeValue(core->ctx,core->fn);
        JS_FreeContext(core->ctx);
    }
    if(core->runtime) JS_FreeRuntime(core->runtime);
    memset(core,0,sizeof *core);
}
int w_init(WCore *core, const char *entry) {
    memset(core,0,sizeof *core);
    core->runtime=JS_NewRuntime();
    if(!core->runtime) return 0;
    JS_SetMemoryLimit(core->runtime,32u<<20);
    JS_SetMaxStackSize(core->runtime,384u<<10);
    core->ctx=JS_NewContext(core->runtime);
    JSContext *ctx=core->ctx;
    if(!ctx) {w_destroy(core);return 0;}
    core->fn=JS_UNDEFINED;
    JSValue result=JS_Eval(ctx,(const char*)code,sizeof(code)-1,"wortspur.js",JS_EVAL_TYPE_GLOBAL);
    if(JS_IsException(result)) return 0;
    JS_FreeValue(ctx,result);
    JSValue global=JS_GetGlobalObject(ctx);
    core->fn=JS_GetPropertyStr(ctx,global,entry);
    JS_FreeValue(ctx,global);
    return JS_IsFunction(ctx,core->fn);
}
JSValue w_call(WCore *core,int argc,const WString *args) {
    JSValue fields[6];
    JSContext *ctx=core->ctx;
    JS_UpdateStackTop(core->runtime);
    if(argc<1 || argc>6) return JS_EXCEPTION;
    int i=0;
    for(;i<argc;i++) {
        if(args[i].length>2*1024*1024) break;
        fields[i]=JS_NewStringUTF16(ctx,args[i].data,args[i].length);
        if(JS_IsException(fields[i])) break;
    }
    JSValue result=i==argc?JS_Call(ctx,core->fn,JS_UNDEFINED,argc,fields):JS_EXCEPTION;
    while(i>0) JS_FreeValue(ctx,fields[--i]);
    return result;
}
