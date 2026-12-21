# Contributing to Wortspur IME

Begin with one sentence a learner actually needs. Recreate the issue with synthetic text. Do not include conversations, wordbooks, user names, captures of private desktop windows or commercial dictionary exports.

## Language changes

1. Add a positive example, a different subject or setting, a correct German counterexample and an ambiguous reading. State the caret, intended text and smallest permissible replacement. Test `inspect`, `selection` and `draft` if the edit spans more than one word.
2. Edit the readable inventory in `app/lexicon.js`, the ranker in `app/lookup.js` or the grammar rules in `app/grammar.js`. Preserve existing sense IDs. Keep feedback short enough to read on a candidate bar. Never award recall credit for an assisted choice.
3. Run the [checks](docs/development.md). For a new expression, verify the German and Chinese, the gap, possible alternative answers, wordbook persistence, undo and the read-only article. A case that was used to write a rule is regression evidence.

## Desktop changes

Use an ordinary account and an isolated checkout. A test must have its own input field and an empty or disposable store. Keep Windows edit locks short. An uncertain input scope, changed selection, moved caret or lost focus must cancel a pending write. No global hooks, clipboard monitoring, analytics or remote lookup. Use real native captures with synthetic data for visible changes. Include text fidelity, protected input and timing results for changes to typing.

## Terms

Contribute only material you may share under the applicable terms. Application changes and independently authored lessons use the [MIT license](LICENSE). Separately licensed dictionary adaptations must carry attribution, change notices and the applicable share-alike terms. See the [noun reference](data/NOTICE.md) and [offline readings](data/READINGS.md). Do not add personal certificates, compiled artifacts or user data.
