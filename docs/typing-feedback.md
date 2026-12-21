# Windows 0.4.1 typing report

21 December 2026 UTC. This source preview focuses on staying in the current text field while writing German. The [offline sample](https://github.com/justinzyc271828-sys/wortspur-ime/releases/download/v0.4.1-preview/Wortspur-Try-0.4.1.html) needs no setup, account or signing certificate. It demonstrates the language behavior. The native candidate window, persistent wordbook and larger reader are Windows features.

## What to try

1. **Order a drink.** In **Ich möchte ein Kaffee.**, the suggestion changes **ein** to **einen**. In **Ich hätte gern ein kaltes Wasser und ein heißen Kaffee.**, it changes the second article only. An order can include one familiar adjective and certain short additions such as **ohne Zucker**. In **Ich möchte ein guter Freund für dich sein.**, the last verb changes the interpretation. The completed sentence keeps its nominative phrase. Earlier suggestions can change as further context arrives.

   ![A short explanation of the change from ein to einen](images/requests-041.png)

2. **Pause after a subject.** After **du bi**, the panel offers **bist** before the pinyin reading **der Stift**. With **mit zhanghao**, Space leaves the spelling in place, while the account sense remains clickable. The keyboard has no reliable way to identify every name. **mit huoche** can still become **mit dem Zug**. Use Space for a suggestion only when **空格选** appears.

   ![The German verb is first and the pinyin reading remains available](images/chat-verb-041.png)

3. **Finish a short sentence.** **Wir stehen auf um 08:30 Uhr.** can be reordered to **Wir stehen um 08:30 Uhr auf.** The preposition stays in place in **Ich stehe auf dem Bahnsteig.** These are local rules. Complex clauses, multiple simultaneous mistakes and ambiguous meanings may receive incomplete advice.

## Applications

The installed build was checked in Edge 159 and Weixin 4.1.10 on one Windows computer. All inputs were disposable test phrases. The screenshots above come from isolated controls. No chat screenshot, conversation or user dictionary is distributed.

| Surface | Observed result |
| --- | --- |
| Edge, multiline field | A typed period triggered the coffee correction missed in 0.4.0. Clicking it preserved punctuation. The completed **Freund** sentence produced no false repair on pause or selection. |
| Edge, rich editor | The second article in the water and coffee order changed. The first phrase and punctuation stayed intact. |
| Edge, inline reading and single-line field | Finishing **huoche** after **mit** offered **dem Zug** and an inline German example with Chinese translation. A space after **zhanghao** preserved the spelling. |
| Weixin, two empty File Transfer Assistant drafts | A blocked paste left the next letter available. Both **du bi** and **du bin** offered **bist**. **续写** staged the change inside the panel and **写入** inserted it once. In another draft, two staged choices produced **Mit dem Zug**. Backspace restored **Mit huo**. Cancel left the host empty. |

The chat panel does not read the clipboard. Use the host editor for pasting. The trial mixed clipboard-based text entry with individual keys in Edge and used individual keys for the chat drafts. The tests sent no messages. They cannot establish long-term reliability or vocabulary retention.

## Draft interruptions

An earlier test in Weixin lost a draft. Its exact cause was not captured. In an isolated Windows text store we reproduced four interruptions with an early build of 0.4.1. A repeated focus notification coincided with a busy read lock, a thread reported focus again, or an unrelated document pushed or popped a context. The updated [text service](../windows/service.cpp) checks the active field, context, permissions and insertion point before retaining the draft. A brief lock conflict allows a bounded retry. Leaving the field, changing the active context or insertion point, switching to a protected field or failing repeated checks still cancels the draft.

The [native test](../tests/tsf_win.cpp) also delays the host layout query by 30 ms. Four keys in the stationary draft made four calls before the fix and zero afterwards. Two layout events then required a single fresh query. Permissions and caret position are still validated separately. See Microsoft's [edit session contract](https://learn.microsoft.com/en-us/windows/win32/api/msctf/nf-msctf-itfcontext-requesteditsession) and [text geometry API](https://learn.microsoft.com/en-us/windows/win32/api/msctf/nf-msctf-itfcontextview-gettextext).

## Language checks

The [typing cases](../tests/typing-flow.cjs) include deliberate mistakes and sentences that should stay unchanged. The 0.4.0 bundle failed 151 of 445 targeted assertions. The final 0.4.1 bundle passed all 445. Some assertions exercise the same sentence through different commands. The tests are development examples and do not estimate accuracy on unseen writing.

The [corpus replay](../tests/natural.cjs) covered 16,589 public German sentences from the [same four files used for 0.4.0](evaluation.md#ordinary-german). Across 259,789 words, no unintended space confirmation was offered. All 10,076 bounded chat probes preserved the draft as the default text. There were 11 intermediate grammar prompts. A clean build also passed 41 base tests, 2,361 generated checks and the x64 and x86 native controls. The reader contains 140,642 headwords, 466,270 further forms and 428 bilingual cards. Coverage varies by entry.

## Timing and remaining risk

An alternating engine-only test used 757 contextual prefixes eight times per version. For 6,056 queries per version the median was 0.071 ms for each. P95 was 0.355 ms for 0.4.0 and 0.366 ms for 0.4.1. Three prefix results changed as expected. These numbers omit Windows editing and drawing.

The [comparison script](../scripts/compare-pinyin.ps1) uses two cloaked x64 RichEdit windows. Each received the same 427 German characters four times. Both active keyboard services and every final string were checked. We timed character dispatch, repaint and immediate message processing. The test uses already composed characters. Physical key delivery, Chinese composition, the display and a user's reaction are outside the measurement.

| Schedule and service | Median ms | P95 ms | P99 ms | Max ms | Above 93 ms / 1,708 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Per-character synchronization, Wortspur 0.4.1 | 8.145 | 13.843 | 21.665 | 55.958 | 0 |
| Per-character synchronization, Microsoft Pinyin | 7.3855 | 12.413 | 18.827 | 90.190 | 0 |
| Shared start during a slower period, Wortspur 0.4.1 | 14.7255 | 411.003 | 752.276 | 1,243.540 | 357 |
| Shared start during a slower period, Microsoft Pinyin | 13.0295 | 350.293 | 742.883 | 1,187.479 | 339 |

With **-Synchronize**, both processes wait for each other before each character. At a 95 ms minimum cadence, median start skew was 0.009 ms and P95 was 0.091 ms. All 1,708 pairs started within 15 ms. The median difference within pairs was +0.727 ms for Wortspur. Both arms exceeded 40 ms twice. See [how to reproduce each schedule](development.md#optional-comparison).

In the earlier shared-start run, one slow key could delay later events. Median start skew rose to 210.535 ms. Only 330 pairs started within 15 ms. Even on that subset, 60 Wortspur and 54 Pinyin observations exceeded 93 ms. A separate 427-character RichEdit control without an input service exceeded 93 ms twice. The machine state and schedule changed between runs. Synchronization improves comparison and does not speed up the installed keyboard.

In a separate insertion-only chat fixture, each run checked 90 drafts and 1,704 key callbacks with painting. A slow run had eight observations over 93 ms and a maximum of 294.856 ms, including the test's window check. Two later rapid runs with the same signed binary had no observations over 93 ms. Long pauses remain possible. These results do not establish a single cause for the slowest events or equivalence to Microsoft Pinyin. See the [previous evaluation](evaluation.md) for the 0.4.0 baseline.
