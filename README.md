# AI Bridge

Move a text conversation to another assistant without connecting accounts. Open index.html or AI-Bridge.html in a current desktop browser. Both are the same standalone application. No build, API key or server required.

1. Explore the fictional examples. Import a supported file or paste a transcript with You: and Assistant: prefixes at the start of lines.
2. Search the original titles and messages. Select a chat and review the output preview. Choose all messages or the last 4 or 10.
3. Enter private names or phrases one per line. Check the preview manually. Automatic rules recognise some email addresses, phone-like numbers and key prefixes. Matches can be wrong or incomplete. Sidebar titles and search use original text.
4. Copy and paste into a fresh chat. The destination changes the handoff instruction only. Alternatively download Markdown, reusable Bridge JSON or choose PDF and Save as PDF in the print dialog.

## Input formats

- ChatGPT mapping JSON follows the current branch. Without a current node it starts at the last mapping entry.
- Claude chat_messages JSON supports human and assistant text.
- Gemini contents with role and text parts. Gemini activity JSON with a Gemini header and title imports titles as separate prompts only. No HTML activity imports.
- Plain TXT and Markdown, plus JSON with role/text messages. Markdown headings are treated as text. Use JSON to preserve speaker labels.
- ZIP scans conversations.json, numbered conversations files and MyActivity.json. Use extracted JSON if raw deflate is unavailable. No ZIP64 or encrypted archives. Limits are 250 MB per ZIP, 50 MB per text/JSON file and 50 MB total extracted conversation JSON per archive. If a recognised JSON file is malformed, empty or unsupported, valid files in the same readable archive still import; review the reported skips before transferring. ZIP structure, unsupported compression and expansion-limit errors still reject the archive. Use smaller batches on low-memory devices.

Only readable text is retained. Unsupported entries, attachments, alternative branches and tools may be omitted. This is a transfer utility, not a lossless archive. Keep originals. No network requests or persistent app storage. Refreshing clears the workspace. Clipboard, printed output and downloaded files remain outside the app. Only share reviewed content. Never commit real exports.

## Contribute

Run node test.cjs with Node 24. To test the interface, install Python and run python -m pip install playwright, python -m playwright install chromium and python browser_test.py. The included GitHub workflow runs both suites. Keep the two HTML files identical; the Node suite checks this. Report issues with browser version, reproduction steps and synthetic examples only. For a new format, include a fictional fixture and expected output. MIT licensed.
