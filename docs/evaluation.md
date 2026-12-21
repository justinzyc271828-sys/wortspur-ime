# Windows 0.4.0 evaluation

21 December 2026 UTC. This is a source preview for Chinese-speaking learners of German. The measurements below use synthetic input or published language corpora. There were no student outcome measurements. A complete end-to-end test of the installed 0.4.0 service in third-party desktop applications is distinct from these local fixtures.

## What changed during writing

1. **Find a word.** In a German sentence, a pinyin, Chinese or English cue can produce a case-aware form. The native panel shows up to three alternatives and avoids repeating the same meaning across noun forms. Short clues can be ambiguous. In a prepositional slot, pausing at **mit huo** now offers **dem Zug** instead of a conjunction. Additional characters can still change the leading sense.
2. **Choose a natural phrase.** After a modal, an appropriate object and one space, a pause of about 310 ms can show [verb completions](images/appointment.png) in a normal field. Click the word or continue typing. A new keystroke invalidates a pending suggestion. A different view of the same knowledge is available by typing a cue after the noun. Read a [phrase-specific example](images/reading.png) before choosing.
3. **Inspect a correction.** A sentence-ending pause or a selection can show a bounded change such as [habe → bin](images/repair.png). Other supported patterns include personal agreement, case, selected prepositions, adjective endings and selected word-order patterns. The choice is optional. The natural-language rules are incomplete.
4. **Return to a word.** The [wordbook](images/wordbook.png) records a selected expression separately from a correct recall. An immediate [article correction](images/recall.png) explains the affected case. The next task can ask for a different part of the phrase. Merely reading a word leaves the book untouched.
5. **Try it without installing.** [The local web sample](images/preview.png) uses the same language commands with a small in-memory book. The generated single-file edition includes bilingual examples. The Windows reader uses a larger indexed dictionary.

The native captures show the actual candidate and companion drawing code with temporary example text. The browser image comes from a separate offline preview. The pale green active choice has an additional left bar. For eight measured normal-mode text/background combinations, the lowest computed [contrast ratio](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) was 5.93:1. Native colors follow system high contrast at startup. The companion's visible control bounds are checked at its minimum size. These captures cannot establish screen-reader usability, colors on every display or complete high-DPI coverage. Full screen-reader and mixed-monitor testing is outstanding.

## Language checks

| Test | Result |
| --- | ---: |
| Core, learning and mobile command tests | 41 passed |
| Existing generated case, order and typing checks | 2,361 passed |
| Beginner checks, including 48 contextual fills and 52 leave-alone sentences | 230 passed |
| Authored phrase families | 24 |
| Combinations of cue and frame, next-word contexts, perfect-tense pairs and recall tasks | 850 + 120 + 96 + 72 passed |
| Single-word teaching senses with a definition and at least one example | 1,437 |
| Additional overlapping literal noun headings checked for gender | 5,542 |
| Headwords / additional forms / sense-specific keys | 140,642 / 466,270 / 34 |
| Headwords with a first-sense example / with a bilingual learner card | 42,148 / 419 |

See [beginner probes](../tests/beginner.cjs), [phrase tests](../tests/practice.cjs), [bounded edits](../tests/writing.cjs) and [reader validation](../tests/readings.cjs). Contextual first-choice performance on the curated 48 probes went from 17 to 48. The examples were used during development, so that change is a regression check, not an independent estimate of accuracy. Every key in the packaged dictionary was read through both architectures. This verifies decoding, not every gloss.

### Ordinary German

The [corpus harness](../tests/natural.cjs) uses pinned inputs from [UD German GSD](https://universaldependencies.org/treebanks/de_gsd/index.html) and [UD German PUD](https://universaldependencies.org/treebanks/de_pud/index.html). Place the four matching CoNLL-U files in `build/dictionaries` and run `node tests/natural.cjs gsd-dev --with-reference` with each of `gsd-dev`, `gsd-test`, `gsd-train` and `pud-test`. The harness checks source digests. The corpora are not shipped.

| Observed on the same 16,589 sentences | Previous engine | 0.4.0 |
| --- | ---: | ---: |
| Word positions inspected | 259,789 | 259,789 |
| Words with any immediate candidate along the way | 455 | 294 |
| Word endings with a possible candidate, including delayed ones | 3,381 | 1,098 |
| Word endings eligible for an unintended space conversion | 0 | 0 |
| First chat choices differing from the draft in 10,076 bounded probes | 1,240 | 0 |

The previous engine was the 0.3.3 language bundle shipped in the 0.3.4 Windows service. The last row uses 5,038 short strings with basic Latin/German letters and simple punctuation, each with and without its final punctuation. A difference means a proposed first choice, not a message sent or an automatic edit. These sentences were used to find over-eager prefix, partial-word and homograph behavior. The result is specific to this replay. It does not prove that all drafting is safe or error-free. The updated engine still raised 11 intermediate grammar hints. The new next-word rule proposed a click-only choice once in 254,232 space positions. No final sentence preview or correction to a selected short sentence was triggered on this corpus.

## Typing performance

The [comparison driver](../scripts/compare-pinyin.ps1) launches two independent x64 Windows RichEdit fixtures on the regular desktop. Their windows are cloaked. Microsoft Pinyin uses its registered profile. The candidate uses an isolated thread-local TSF registration and activation manifest. The harness verifies the keyboard event sink, the candidate module path, an actual candidate click and all German text. The thread-local profile need not appear in enumeration. The Pinyin profile ID is checked before and after.

Each pair receives identical precomposed German characters at a target cadence of 95 ms. Each client gets four runs of 427 characters. Launch order is balanced. Times cover WM_CHAR dispatch, redraw and immediate queue draining in milliseconds. Percentiles pool all 1,708 observations per client, using the ordinary median and sorted index floor((n−1)q) at the other quantiles.

| x64 editor | P50 | P95 | P99 | Maximum | Above 40 ms | Above 93 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Microsoft Pinyin | 5.939 | 134.281 | 190.572 | 352.760 | 279 | 195 |
| Wortspur 0.4.0 | 6.536 | 145.612 | 207.748 | 386.873 | 258 | 192 |

The median within-pair difference was +0.485 ms. Both exceeded 40 ms at 247 corresponding positions. The median actual start skew was 0.175 ms and P95 was 27.238 ms. Among 1,254 pairs starting within 15 ms of each other, P95 was 143.650 ms for Wortspur and 126.096 ms for Pinyin. There is a large shared tail, and Wortspur still has slower upper percentiles. The trials do not demonstrate equal smoothness. [Measured samples by run](pinyin.json) include the hash of the pre-signing candidate.

The first four-pair comparison during development produced a Wortspur median of 6.710 ms and P95 of 134.227 ms versus 6.182 and 116.336 ms for Pinyin. Both arms exceeded 40 ms at 238 of the same positions. A separate instrumented build captured a 130.078 ms interval inside one engine call. Elapsed time includes any thread preemption. The time outside the callbacks also contained long waits.

The optimized lookup avoids decoding buckets for impossible multiword joins, skips unnecessary option construction for literal function words and adjectives, and uses an ASCII normalization path. An alternating QuickJS comparison checked identical responses on 757 contextual prefixes and measured 6,056 queries per side. Median query time changed from 0.200 to 0.141 ms and P95 from 1.897 to 1.503 ms. The maximum rose from 20.578 to 28.393 ms. The paired editor comparison and the isolated engine benchmark answer different questions. Neither measures physical keystroke delivery, Chinese composition, display latency, full application rendering or a learner's response.

## Design references

- [Microsoft Pinyin](https://support.microsoft.com/en-gb/windows/hardware/input-devices/microsoft-simplified-chinese-ime) makes focus and candidate selection visible. Wortspur reserves Space for normal German word boundaries unless a narrow cue has the visible **空格选** indicator. Suggestions for the next word leave normal typing alone.
- [Microsoft SwiftKey](https://support.microsoft.com/en-us/swiftkey-keyboard/how-does-the-microsoft-swiftkey-prediction-bar-work) exposes three choices and a route to literal input. The Windows bar uses three visible choices, the chat editor offers the original draft and a corrected form can be reversed.
- [Gboard](https://support.google.com/gboard/answer/7068415?hl=en) demonstrates a visible, optional correction action. Wortspur limits its own suggestions to local rules and makes the changed words reviewable. The comparison concerns public interaction patterns, not parity with any service's grammar coverage or supported languages.

## Release boundaries

The service was tested in local Windows controls, a synthetic Chromium-style store, an insertion-only chat store and masked or excluded fields. These are not live Weixin or Edge acceptance tests. Mobile command tests do not validate an Android or Apple device. Public binary signing, device validation, application compatibility and learner studies are separate gates. See [Security](../SECURITY.md) and [Build and verify](development.md).
