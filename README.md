# Wortspur IME

[简体中文](README.zh-CN.md) · [Try it locally](#try-it-locally) · [Windows build](docs/development.md) · [Evidence and limits](docs/typing-feedback.md)

An offline German input method for Chinese-speaking learners. Start a sentence in German. When a word is missing, type pinyin, Chinese or English. Pick a form that fits, see a short explanation, then keep writing in the same field.

**Windows 0.4.1 · source preview.** [Download the offline sample](https://github.com/justinzyc271828-sys/wortspur-ime/releases/download/v0.4.1-preview/Wortspur-Try-0.4.1.html) and open it locally, or see [what changed](docs/typing-feedback.md). This tree includes the x64 and x86 Windows text services, the desktop wordbook, a browser sample and the offline dictionary data. There is no public installer or store release in this repository.

![A Windows candidate bar offers three verbs for an appointment](docs/images/appointment.png)

Write **Ich möchte einen Termin** and a space. Pause to choose **vereinbaren** (make an appointment), **verschieben** (reschedule) or **absagen** (cancel). Type on to ignore the suggestions. The next-word strip leaves Space, Enter and Tab to the editor. Clicking a completion and immediately pressing Backspace restores the space.

## Try it locally

Download the source tree, extract it and open [demo/index.html](demo/index.html) in a browser. Try **约时间**, **点咖啡**, **坐火车**, **说感受**, **改语法** or **查词形**. No login, network connection, browser extension or Windows registration is needed. To take a single file with you, run `node scripts/preview.cjs` and open `out/Wortspur-Try-0.4.1.html`. This adds the authored bilingual examples. Practice state disappears on refresh.

| Try this | What to look for |
| --- | --- |
| `Ich fahre mit huoche` | **dem Zug** comes first. When **空格选** is visible a space can accept it. Immediate Backspace restores the cue. |
| `Ich möchte ein Kaffee.` | Check **ein → einen**. A second noun in a short order can share the first verb. |
| `Ich bin 饿` and `Ich habe 饿` | **hungrig** fits the first frame, **Hunger** the second. |
| `Ich möchte eine Frage wen` | **stellen** completes the phrase. Review it later as **eine Frage stellen**. |
| `Ich habe gestern gegangen.` | Pause or select the sentence. Check **habe → bin** before making the change. |
| Select `gefahren` | Inspect the participle and **fahren**. Reading is separate from adding the word to the book. |

## A small keyboard, a separate place to practice

![A single auxiliary change and its reason](docs/images/repair.png)

The green bar shows at most three choices per page. Click **释义** to open a definition and example in place. In a supported Weixin field, click **德语** to compose a private draft, **续写** to keep composing, or a candidate to insert it. The keyboard does not send messages. The application determines which input and selection operations it supports.

![An appointment phrase with its example inside the candidate bar](docs/images/reading.png)

The wordbook distinguishes assisted selections, spellings observed during typing and delayed recall. For example, after writing **vereinbaren**, fill in **Wir möchten … vereinbaren.** The task changes as the learner answers. A spelling count is not a mastery score. See the [learning model](docs/learning.md).

![Answer feedback explains why Termin takes einen](docs/images/recall.png)

## Build and evaluate

Use a normal Windows account with PowerShell 7.4+, Visual Studio C++ Build Tools, a current Windows SDK, Node.js and Python. In a fresh checkout run

~~~powershell
pwsh -NoProfile -File scripts/verify.ps1 -NativeInteraction
~~~

The checks build both services and exercise temporary controls without installing the keyboard. Start `out/windows-0.4.1/x64/Wortspur.exe` to try the companion. Read the [build guide](docs/development.md) and [security notes](SECURITY.md) before working with system registration. A self-built executable is not publicly trusted.

The Windows reader covers 140,642 headwords and 466,270 additional forms. The smaller typing vocabulary has 1,627 curated entries, including 24 targeted collocations, plus 6,085 supplemental nouns. The reader does not offer every sense, example or Chinese translation. Grammar support is selective. See the [0.4.1 tests and limitations](docs/typing-feedback.md) and the [earlier 0.4.0 evaluation](docs/evaluation.md).

## License

Use the application code and independently authored lessons under [MIT](LICENSE). The supplemental noun table and adapted dictionary data have separate [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) terms. Preserve [noun attribution](data/NOTICE.md), [reading attribution](data/READINGS.md), [QuickJS-NG notices](vendor/quickjs/README.md) and applicable license text when redistributing. Commercial use is possible under these terms. No commercial dictionary, personal study book or signing key is bundled.

[Contributing](CONTRIBUTING.md) · [Security and privacy](SECURITY.md) · [Third-party notices](NOTICE.md)
