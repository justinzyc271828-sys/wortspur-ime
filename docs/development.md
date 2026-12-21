# Build and verify

The 0.4.1 build writes to its own directory. The default build uses the checked-in German data and the vendored QuickJS-NG sources. No package manager, language service, Java server, account, downloaded wordbook or private signer is required. Use a fresh checkout. Avoid parallel builds in one directory because the targets share generated data.

## Preview the language engine

Use Node.js 22 or later and Python 3.11 or later. Open `demo/index.html` directly from a complete source tree, or run the following commands from the root to create a single file with the authored examples and check the language suite.

~~~sh
node scripts/preview.cjs
node scripts/bundle.cjs
python -B -X utf8 scripts/reference.py
python -B -X utf8 scripts/readings.py
node --test tests/engine.test.js tests/learning.test.js tests/mobile.test.js
node tests/beginner.cjs
node tests/practice.cjs
node tests/readings.cjs
~~~

Open `out/Wortspur-Try-0.4.1.html` in a browser. The preview uses no service worker or saved wordbook. Use a normal keyboard in this field to avoid two keyboards acting on it. The generated page embeds the authored bilingual examples. The native Windows reader has a larger vocabulary.

## Windows x64 and x86

Use a non-elevated, 64-bit PowerShell 7.4 or later on x64 Windows with Visual Studio Build Tools, the Desktop development with C++ workload, a recent Windows SDK, Node and Python on PATH. The build expects `node.exe`, `python.exe`, `pwsh`, Microsoft’s `vswhere.exe`, MSVC C++20, C11 atomics and the Windows SQLite system library. Keep the build directory on a local disk. The native control tests require an interactive Windows session, including its desktop compositor.

~~~powershell
pwsh -NoProfile -File scripts/verify.ps1 -LanguageOnly
pwsh -NoProfile -File scripts/verify.ps1 -NativeInteraction
~~~

The second command builds both architectures and the companion, validates installer resources and rollback in temporary project folders, runs language, dictionary and storage tests, and exercises TSF, RichEdit and the study window. It does not register the product or change trust. Omit `-NativeInteraction` to skip the interactive control checks. A test may create a temporary thread-local TSF profile on its own thread. No physical keystrokes are sent to an existing window.

Start with `out/windows-0.4.1/x64/Wortspur.exe` for the desktop practice window. It can run without a system install. A build of `WortspurSetup.exe` made this way is unsigned. Its presence is not evidence of public trust. Windows registration requires a trusted deployment process, matching architecture-specific services and administrator access. This preview does not distribute a signing certificate. Keep a matching installer for uninstallation. For a new release identity, update the service and profile GUIDs, names, version resources, activation manifest, scripts and test fixtures together.

## What to inspect

| Location | Responsibility |
| --- | --- |
| `app/lexicon.js`, `grammar.js`, `lookup.js`, `memory.js` | Curated senses, verb frames, context ranking and review tasks |
| `core/keyboard.js`, `native/core.c`, `windows/engine.hpp` | Bounded commands, in-process engine and native candidate data |
| `windows/service.cpp`, `context.hpp`, `panel.hpp` | TSF focus and edit sessions, protected fields, the non-activating candidate window |
| `windows/typing.hpp`, `study.hpp`, `pad.cpp` | Reader preparation, vocabulary-only queue, local SQLite store and the companion |
| `data/`, `scripts/readings.py`, `scripts/reference.py` | Editable compact sources, per-sense cards and lookup indexes |
| `tests/` | Positive cases, controls, actual native fixtures and non-installing resource verification |

The `--select` and `--extract` switches are editorial rebuilds that require separate, pinned upstream inputs. Leave them off for an ordinary build. The build creates `data/reference.json` and files in `build/`, `checks/` and `out/`. These outputs are not tracked.

## Optional comparison

After building x64, with Microsoft Pinyin already enabled, use a new tag for each test.

~~~powershell
pwsh -NoProfile -File scripts/compare-pinyin.ps1 -Tag aligned -Synchronize
pwsh -NoProfile -File scripts/compare-pinyin.ps1 -Tag scheduled
~~~

The first command waits for both editors before each character and treats the cadence as a minimum interval. The second sets a common start time and lets a delayed editor catch up. Both verify the key sink and exact final text. Look at actual start-time skew before interpreting the results under `checks/pinyin-aligned/` and `checks/pinyin-scheduled/`. Each editor runs in its own process with a cloaked window. The two processes compete for resources. Avoid concurrent builds. Neither test measures physical key-to-screen latency or Chinese conversion accuracy. See the [0.4.1 report](typing-feedback.md).
