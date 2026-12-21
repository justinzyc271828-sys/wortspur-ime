# Wortspur IME

[English](README.md) · [构建说明](docs/development.md) · [实测与限制](docs/typing-feedback.md)

一款为中文母语者设计的离线德语输入法。先写你会的部分，想不起的词用拼音、中文或英语代替。选好词形，看一句解释，留在原来的输入框接着写。

**Windows 0.4.1 源码预览版。** 可以[下载离线体验页](https://github.com/justinzyc271828-sys/wortspur-ime/releases/download/v0.4.1-preview/Wortspur-Try-0.4.1.html)在本机打开，也可以先读[本次更新](docs/typing-feedback.md)。仓库包含 x64 和 x86 两套 Windows 输入服务、桌面词本、浏览器体验页和离线词典数据。本次没有面向公众的安装程序或应用商店版本。

![输入预约后，候选栏给出三个动作](docs/images/appointment.png)

写完 **Ich möchte einen Termin** 后按一次空格，稍停一下。选择 **vereinbaren** 约时间、**verschieben** 改期，或 **absagen** 取消。继续打字就略过建议。普通编辑框里，这一组接写建议不会占用空格、回车或 Tab。点错后立即退格，可以恢复到那个空格。

## 不安装，先试用

下载源码，解压后打开 [demo/index.html](demo/index.html)。页面里可以切换「约时间」「点咖啡」「坐火车」「说感受」「改语法」「查词形」。无需登录、联网、浏览器扩展或注册输入法。需要单文件版时，运行 `node scripts/preview.cjs`，打开 `out/Wortspur-Try-0.4.1.html`，里面还收录了原创双语例句。刷新页面会清空练习记录。

| 试着输入 | 看看会发生什么 |
| --- | --- |
| `Ich fahre mit huoche` | 首选是 **dem Zug**。出现「空格选」才可以用空格确认。紧接着退格就能恢复拼音。 |
| `Ich möchte ein Kaffee.` | 看 **ein → einen** 的修改建议。简单的并列点单也能检查第二个名词的冠词。 |
| `Ich bin 饿` 和 `Ich habe 饿` | 前一句适合 **hungrig**，后一句适合 **Hunger**。 |
| `Ich möchte eine Frage wen` | 选 **stellen** 补完句子。以后按 **eine Frage stellen** 整组练习。 |
| `Ich habe gestern gegangen.` | 在句号后稍停，或选中整句。看清 **habe → bin** 后再决定要不要改。 |
| 选中 `gefahren` | 查看第二分词和原形 **fahren**。查词和加入词本分开操作。 |

## 写作时轻提示，有空再回想

![候选栏给出助动词修改建议](docs/images/repair.png)

绿色候选栏每页最多三个选项。点「释义」原地展开词义和例句。在支持的微信输入框里，点「德语」打开草稿面板，点「续写」继续组句，点候选写入草稿。输入法不会帮你发送消息。能否读取选区和替换文字取决于应用本身。

![在原来的候选栏里看完整搭配和例句](docs/images/reading.png)

词本分别记录选词、观察到的独立拼写以及隔一段时间后答对的次数。比如刚用过 **vereinbaren**，回想时先补 **Wir möchten … vereinbaren.** 随着练习深入，题目会变。手打过不代表已经掌握。详见[学习方式](docs/learning.md)。

![反馈指出为什么要写 einen Termin](docs/images/recall.png)

## 构建与核验

使用普通 Windows 账户，准备 PowerShell 7.4 或更高版本、Visual Studio C++ 生成工具、较新的 Windows SDK、Node.js 和 Python。在干净的源码目录中运行

~~~powershell
pwsh -NoProfile -File scripts/verify.ps1 -NativeInteraction
~~~

检查会构建两套服务，并在临时控件中测试，不会安装输入法。运行 `out/windows-0.4.1/x64/Wortspur.exe` 可以先试桌面写作和词本。注册输入法前请看[构建说明](docs/development.md)及[安全说明](SECURITY.md)。本地自行构建的程序没有面向公众的可信签名。

Windows 查词覆盖 140,642 个词头和 466,270 个额外词形。打字用的词库有 1,627 条精选条目，其中包括 24 组重点搭配，另有 6,085 个补充名词。部分词条没有中文翻译或例句，语法建议也只覆盖部分规则。详见 [0.4.1 实测与限制](docs/typing-feedback.md)及[早期的 0.4.0 评测记录](docs/evaluation.md)。

## 许可

程序代码和独立编写的学习材料采用 [MIT](LICENSE)。补充名词表和改编的词典数据另按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 使用。分发时请保留[名词表署名](data/NOTICE.md)、[词典署名](data/READINGS.md)、[QuickJS-NG 声明](vendor/quickjs/README.md)和相关许可文本。满足各自许可条件时可商用。仓库不包含商业词典、私人词本或签名密钥。

[贡献指南](CONTRIBUTING.md) · [安全与隐私](SECURITY.md) · [第三方声明](NOTICE.md)
