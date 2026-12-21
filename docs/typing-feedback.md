# Typing feedback for the 0.4.1 development branch

The [published Windows preview](https://github.com/justinzyc271828-sys/wortspur-ime/releases/tag/v0.4.0-preview) remains at 0.4.0. The only output needed to try the language changes without registration is `out/Wortspur-Try-0.4.1.html` after `node scripts/preview.cjs`. This branch has its own Windows identities and no public installer. Do not add a test root certificate to try the sample.

## What the 0.4.0 desktop trial revealed

The Windows keyboard was exercised in a dedicated Edge window and an empty Weixin File Transfer Assistant draft. The panel offered three appointment verbs, displayed an inline example, inserted the second verb and reversed it with Backspace. It also explained **Streichhölzern** without replacing the selected text. Accepting **haben → sind** in a rich editor preserved the rest of the sentence. Both a pause and a full selection missed **Ich möchte ein Kaffee.**

In the Weixin trial the train suggestion appeared at **mit huo**. The first and second senses of **Zug** appeared inline. Staging **mit dem Zug** left the host blank. Committing it wrote the text once. A separate **du bin** trial offered **bist** and staging it produced **du bist**. At the earlier **du bi** prefix the first suggestion had been **der Stift**. Pasting into the panel led to a blocking warning. There was also an interrupted draft. Its exact cause was not observed. No message was sent or chat transcript retained.

## Changes to exercise

1. **Try a polite order.** Enter **Ich hätte gern ein großen Tisch.** One proposal adjusts the article and adjective together. **Ich möchte ein Arzt werden.** keeps the predicate nominative. A simple second object can inherit the order verb in **Ich möchte ein Brötchen und ein Schwarztee.** The suggestion is optional. The keyboard does not parse arbitrary coordinate phrases.

   ![The preview shows the changed article and the reason](images/requests-041.png)

2. **Pause after a subject.** **du bi** prioritizes **bist**, keeping other readings available. **Kommst du bi** does not offer a duplicate finite verb. After a bare preposition that could introduce a name, Space is more conservative about pinyin conversion. **mit zhanghao** keeps its literal spelling on Space. The account sense remains clickable. **mit huoche** can still be confirmed with Space. This is a contextual policy, not a name detector.

   ![Paused chat fixture using the new finite verb ranking](images/chat-verb-041.png)

3. **Finish the sentence.** Try **Wir stehen auf um 08:30 Uhr.** The proposed order is **Wir stehen um 08:30 Uhr auf.** The rule is deliberately narrow. **Ich stehe auf dem Bahnsteig.** and **Ich stehe auf dich.** do not move the preposition. A clock expression has to meet the supported time format. Arbitrary numeric strings are excluded.
4. **Continue after a blocked paste.** The keyboard does not read the clipboard. It shows a short notice and accepts the next typed letter without a recovery key. A repeated same-document focus event preserves the live draft only after rechecking focus, context, field, scope and insertion point. A real focus change, masked scope or invalid range must still cancel it.

## Verification and limits

[Language cases](../tests/typing-flow.cjs) exercise these changes and deliberately correct counterexamples. The 323 checks cover multiple commands on some of the same inputs. They are not independent user observations. The release bundle failed 130 of these targeted assertions. The development bundle passed all 323. [Native tests](../tests/tsf_win.cpp) exercise the panel and insertion path. The previous DLL reproduced both the duplicate focus reset and loss of subsequent input after a blocked paste in isolated test controls. That does not establish that a duplicate notification caused any particular interruption in Weixin.

The [older performance report](evaluation.md) applies only to 0.4.0. The new candidate has been exercised with disposable Windows controls and the local browser sample. A newly installed 0.4.1 build has not been tested in a live conversation. Never treat these test results as evidence of long-term learning.
