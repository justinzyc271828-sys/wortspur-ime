# Security and privacy

Treat the input method as sensitive software. The native service runs inside the applications that load it. Build only from sources you have inspected. This source preview ships no installer and asks you to install no root certificate. Do not bypass operating system security checks.

## Reporting

If private vulnerability reporting is enabled on the repository, use **Security → Report a vulnerability**. Otherwise open an issue requesting a private contact channel without disclosing technical details. Use only synthetic input. Include the version, architecture, editor type and what was expected. Never attach chat screenshots, keystroke recordings, personal dictionaries, credential fields or a copy of your wordbook.

## Data boundaries

- In supported Windows editors the keyboard uses a local range of up to 96 UTF-16 code units on the left, including any selection, and up to 14 on the right. A selection must fit within 72 units. The service checks input scope before reading. Protected fields are excluded and unsupported fields can be unavailable.
- The Weixin panel works on a draft entered into the panel. It does not read a chat transcript. The explicit insert action writes into the focused editor. Sending the message is up to the writer. The keyboard does not control how the host application processes or stores a draft.
- The native wordbook stores known vocabulary identifiers, counters and review dates on the device. An identifier may contain a whole catalogued expression. A choice can reveal what a person is studying. Treat the book and any CSV export as private. Lookup alone does not add a word. The local preview page keeps practice state only in memory and does not use the system wordbook.
- The optional local index is read only if already present. Its source books, personal lookup data and indexes are absent from this repository. The keyboard has no online dictionary fallback.
- The companion can copy writing when the user explicitly clicks **复制全文**. The service does not monitor the clipboard. Do not use the practice field for passwords, payment information or secrets. Store exports and backup files responsibly.

The keyboard does not certify third-party editors, protect data from other programs running as the same user, or guarantee that an application labels its fields correctly.
