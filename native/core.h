#pragma once
#include <quickjs.h>
#ifdef __cplusplus
extern "C" {
#endif
// Single thread per engine. Only constants are evaluated, all input is passed by value.
typedef struct {
    JSRuntime *runtime;
    JSContext *ctx;
    JSValue fn;
} WCore;
typedef struct {
    const uint16_t *data;
    size_t length;
} WString;
int w_init(WCore *core, const char *entry);
void w_destroy(WCore *core);
JSValue w_call(WCore *core, int argc, const WString *args);
#ifdef __cplusplus
}
#endif
