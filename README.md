# ChatGPT Conversation Bookmark Sidebar

A Microsoft Edge extension built with Manifest V3 that adds a collapsible bookmark sidebar to ChatGPT conversation pages.

The sidebar automatically groups each turn as "your prompt + GPT reply", keeps a compact outline on the right side of the page, highlights the current turn in view, and lets you jump back to any part of a long conversation quickly.

## Features

- Detects ChatGPT conversation turns automatically
- Shows a compact summary for each prompt and reply pair
- Smooth-scrolls to the selected turn when a sidebar item is clicked
- Highlights the turn currently visible in the viewport
- Updates automatically for streaming replies, new messages, and SPA conversation switches
- Uses Shadow DOM to reduce style conflicts with the ChatGPT page
- Supports browser-language-based localization through the extension i18n system

## Localization

User-visible text is localized automatically based on the browser UI language.

Currently included locales:

- `en`
- `zh_CN`
- `zh_TW`

Extension metadata such as the name and description also uses the same localization system via `_locales`.

## Project Structure

```text
.
├─ _locales/
│  ├─ en/messages.json
│  ├─ zh_CN/messages.json
│  └─ zh_TW/messages.json
├─ scripts/
│  └─ validate-extension.ps1
├─ src/
│  └─ content/
│     ├─ debug.js
│     ├─ i18n.js
│     ├─ index.js
│     ├─ message-extractor.js
│     ├─ page-sync.js
│     ├─ scroll-manager.js
│     └─ sidebar-renderer.js
├─ .editorconfig
├─ .gitattributes
├─ .gitignore
├─ manifest.json
└─ README.md
```

## Load In Edge

1. Open `edge://extensions/`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select this repository root directory
5. Open or refresh a ChatGPT conversation page

## Validate Locally

Run the repository validation script in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\validate-extension.ps1
```

The validator checks:

- `manifest.json` can be parsed
- all content script paths exist
- locale files can be parsed
- locale key sets stay aligned with the default locale
- `__MSG_*__` references in the manifest are valid
- `i18n.t("...")` keys used in source files exist in the default locale
- no leftover temporary `.new` or `.runtime` source files remain

## Publish Checklist

- Reload the unpacked extension in Edge
- Verify the sidebar appears on `https://chatgpt.com/`
- Test at least one long conversation with 20+ turns
- Switch the browser UI language and confirm localized text changes as expected
- Run `.\scripts\validate-extension.ps1`

## Notes

- No build step is required
- The extension currently targets `chatgpt.com` and `chat.openai.com`
- DOM extraction uses stable attributes first and only falls back to text heuristics when necessary
