# Naosu — Overview Plan

Naosu (直す, "to fix") is a small desktop tool that corrects your writing in any app.
You select some text, press a hotkey, and Naosu shows a corrected version that you can
accept with one click. It runs on Windows and macOS and uses your own AI API key.

This document is the overview plan. It says what we are building, how it is put
together, in which order we build it, and how we work on it with Claude Code. It is a
living document: when a decision changes, this file changes in the same pull request.

## 1. Goals

- Correct grammar, spelling and punctuation in text selected in **any** desktop app.
- Work the same way on **Windows and macOS** from one codebase.
- Use the **user's own API key**. No Naosu server, no account, no telemetry.
- Stay small and quiet: sit in the tray, use little memory, open in well under a second.

## 2. Scope

### In version 1

- Global hotkey that checks the currently selected text.
- Popup showing the corrected text, with each change highlighted and explained.
- Accept (replace the text in the original app) and Dismiss.
- Settings: API key, model, hotkey, launch at startup.
- Tray icon with a menu.

### Not in version 1

These are possible later, but we deliberately leave them out now.

- Live underlines while typing (needs the OS accessibility APIs, a much bigger project).
- Browser extension.
- Offline rule-based checker (for example Harper or LanguageTool).
- Rewrite modes such as "more formal" or "shorter".
- Linux support, auto-update, code signing.

## 3. How it works for the user

1. The user selects text in any app (Word, Slack, a browser, a terminal editor).
2. The user presses the hotkey (default `Ctrl+Shift+G`, `Cmd+Shift+G` on macOS).
3. Naosu copies the selection, then puts the user's previous clipboard content back.
4. A small popup opens near the cursor and shows a loading state.
5. The corrected text appears, with changes highlighted and a short reason for each.
6. The user presses **Accept** (or `Enter`). Naosu returns focus to the original app
   and pastes the corrected text over the selection.
7. `Esc` closes the popup and changes nothing.

## 4. Architecture

Naosu is a [Tauri v2](https://tauri.app) app. Tauri gives us a small Rust core and a
web page for the user interface.

```
┌──────────────────────────── Naosu ────────────────────────────┐
│                                                               │
│  Rust core (small)                 Web UI (JavaScript)        │
│  ─────────────────                 ───────────────────        │
│  • global hotkey                   • popup window             │
│  • simulate copy / paste           • settings window          │
│  • clipboard save / restore        • checking engine:         │
│  • OS keychain (API key)             prompt → AI → parse →    │
│  • tray icon, windows                diff                     │
│                                                               │
│         ◄──── Tauri commands and events (invoke) ────►        │
└───────────────────────────────┬───────────────────────────────┘
                                │ HTTPS
                                ▼
                        AI provider API
```

The rule for splitting the work: **Rust only does what a web page cannot do.**
Everything else is JavaScript, so most of the code is easy to read and easy to test.

### Technology choices

| Area | Choice | Why |
|---|---|---|
| App shell | Tauri v2 | Small app size, low memory, JavaScript UI |
| UI | Native Web Components, no framework | The UI is two small windows; no build-heavy framework needed |
| Hotkey | `tauri-plugin-global-shortcut` | Official plugin |
| Clipboard | `tauri-plugin-clipboard-manager` | Official plugin |
| Key presses | `enigo` crate | Simulates copy and paste on both systems |
| API key storage | `keyring` crate | Uses Windows Credential Manager and macOS Keychain |
| Settings | `tauri-plugin-store` | Simple JSON settings file (never holds the API key) |
| Launch at startup | `tauri-plugin-autostart` | Official plugin; a Launch Agent on macOS, a registry entry on Windows |
| Opening pages | `tauri-plugin-opener` | Official plugin; opens the Claude Console and the macOS Accessibility settings |
| Diff | `diff` npm package (jsdiff) | Word-level diff for the highlights |
| AI client | `@anthropic-ai/sdk` | Official Claude client; gives retries, timeouts and typed errors |
| Response validation | Hand-written, no library | The response shape is small, so a schema library is not worth the dependency |
| Bundler | Vite | Packs the engine and its npm packages into files the window can load; Tauri's own guides use it |
| Tauri JS API | `@tauri-apps/api` | Official way for the page to talk to the Rust core |
| JS lint and format | Biome | One small tool for both jobs, with almost no setup |
| JS tests | Vitest | Fast, no configuration |
| Rust tests | `cargo test` | Built in |
| CI | GitHub Actions | Free Windows and macOS build machines |
| Installers | `tauri-apps/tauri-action` | Official action that builds the installers and attaches them to a release |

### The checking engine

The engine is plain JavaScript with no dependency on Tauri or the OS, so it can be
tested completely on its own.

- **Input:** the selected text.
- **Output:** the corrected text plus a list of changes:

  ```json
  {
    "corrected": "I have an apple.",
    "changes": [
      { "original": "has", "replacement": "have", "reason": "Subject-verb agreement" },
      { "original": "a apple", "replacement": "an apple", "reason": "Article before a vowel sound" }
    ]
  }
  ```

- **Provider interface:** one small interface (`check(text) → result`) with one
  implementation per AI provider. Version 1 ships one provider; adding another later
  means adding one file.
- **Safety checks:** the response is validated before it is shown. If the AI returns
  something that is not valid, the user sees a clear error, never broken text.
- **Rule for the prompt:** fix mistakes only. Do not change the meaning, the tone, or
  the language of the text.

## 5. Milestones

Each milestone is one branch and one pull request. Each has a "done when" check so
that both the human and the agent know when to stop.

| # | Milestone | What is built | Done when |
|---|---|---|---|
| M0 | Project setup | Tauri scaffold, `CLAUDE.md`, lint and format, test runners, CI building on Windows and macOS | An empty window opens with `npm run tauri dev` on both systems, and CI is green |
| M1 | Checking engine | Prompt builder, provider client, response validation, diff | Unit tests pass against a fake provider, and a small script corrects a sample sentence with a real key |
| M2 | Hotkey and capture | Global hotkey, simulated copy, clipboard save and restore | Pressing the hotkey in Notepad and TextEdit logs the selected text, and the old clipboard content is still there afterwards |
| M3 | Popup | Popup window with loading, result, and error states; highlighted changes with reasons | Hotkey → popup shows a real correction for the selected text |
| M4 | Apply | Return focus to the original app, paste the correction, restore the clipboard | Accept replaces the selection correctly in TextEdit on macOS and Notepad on Windows; other apps are checked through daily use |
| M5a | Settings and tray | Tray menu, settings window, API key in the keychain, model option | The key and model can be saved in Settings, and the popup uses them after a restart |
| M5b | Setup | Hotkey option, launch at startup, setup guide (including the macOS Accessibility permission) | A fresh install can be set up and used without touching any file by hand |
| M6 | Packaging | App icon, installers (setup `.exe` / `.dmg`) built by CI on a version tag, README with install steps | Both installers download from a GitHub release and install cleanly |

M1 comes before the OS work on purpose. It has no dependency on Windows or macOS, so
it can be built and fully tested anywhere, and it proves the AI part early.

M1 was built before M0. It created `package.json` and Vitest, so M0 no longer needs
to; M0 still adds the Tauri scaffold, lint and format, and CI.

## 6. Risks and open questions

### Risks

| Risk | Plan |
|---|---|
| **Focus.** If the popup takes keyboard focus, the paste on Accept goes to the wrong window. | Remember the original app and return focus to it before pasting, both in M4. This is the trickiest part of the project, so M4 gets extra manual testing. |
| **Clipboard timing.** After the simulated copy, the clipboard does not change instantly, and some apps are slow. | Wait for the clipboard to change, with a timeout, rather than using a fixed delay. |
| **Apps that block simulated keys** (some password fields, admin windows, remote desktops). | Detect "nothing was copied" and show a friendly message. Do not try to work around it. |
| **macOS permission.** Simulating key presses needs the Accessibility permission. | First-run guide in M5 that explains why and opens the right settings page. |
| **Web view differences.** Windows uses WebView2 (Chromium), macOS uses WKWebView (Safari). | Use only widely supported web features; check the popup on both systems in M3. |
| **AI latency and cost.** A slow answer makes the tool feel broken. | Use a fast, small model by default; show the loading state at once; set a maximum text length. |
| **Unsigned app warnings** on install. | Accepted for version 1 (personal use). Signing is a later decision. |

### Open questions

None at the moment.

### Decided

- **First AI provider:** Claude, default model `claude-haiku-5-5`, with the model name
  editable in settings. Each provider is one file under `src/engine/providers/`.
- **Provider selection:** the rest of the app never imports a provider file. It uses
  `selectedProvider` from `src/engine/providers/index.js`, which names the provider's key,
  key page and default model and creates it. The JSON shape every provider must return is
  in `src/engine/schema.js`. Adding a provider means adding its file and choosing it in
  `index.js`. The keychain entry, the development `ANTHROPIC_API_KEY` variable, the key
  page address in Rust and the content security policy still name Anthropic, because
  renaming the keychain entry would lose every saved key.
- **Maximum text length** for one check: 5,000 characters.
- **Lint and format:** Biome for JavaScript, chosen over ESLint plus Prettier because
  one tool does both jobs with less setup. It follows the existing style (two spaces,
  lines up to 100 characters). Markdown is left out, because Biome pads table columns
  and makes `PLAN.md` hard to edit. Rust uses the built-in `cargo fmt` and
  `cargo clippy`.
- **Hotkey:** Ctrl+Shift+Space on both systems, because few apps use it. Cmd+Shift+Space
  was tried first, but newer macOS versions use it to open Siri. It becomes a setting in
  M5.
- **Clipboard restore:** only plain text and images are saved and put back. Other kinds,
  such as copied files or formatted text, are lost or become plain text. The plugin
  supports only these two, and they cover almost all real use.
- **Remembering the front app** moved from M2 to M4, where it is used, to keep M2 small.
- **Capture timing:** the clipboard is cleared before the copy, then read every 20 ms
  for up to one second. Clearing it first is the only way to notice a copy of text that
  equals the old clipboard text.
- **Logging the captured text:** development builds print it to the terminal for the
  M2 check. Release builds never print it.
- **Popup position:** just below and to the right of the mouse pointer, moved inside the
  screen when it would run off an edge. It is placed again from the saved pointer point
  each time it changes size, because on macOS a resize keeps the bottom edge fixed.
- **Popup size:** the height fits the content, up to 400 points, then it scrolls.
- **Popup behaviour:** Esc or clicking elsewhere closes it. The top line shows the
  corrected text with only the new words highlighted; removed words are shown in the
  list of changes.
- **API key until M5:** development builds read `ANTHROPIC_API_KEY` from the
  environment. Release builds do not, and get the key from the keychain in M5.
- **Claude client in the page:** the SDK's `dangerouslyAllowBrowser` option is turned on.
  The SDK blocks browser use to protect keys on public web pages; Naosu's page runs only
  on the user's computer with their own key. The page may only connect to
  `api.anthropic.com`.
- **Popup tests:** the popup's logic is unit tested as plain functions; drawing is checked
  by hand. No fake browser library is added.
- **Returning to the original app:** when the hotkey is pressed, Naosu remembers which
  app is in front. On Accept it brings that app back and waits until it is in front
  before pasting; on Esc it brings it back too. Clicking elsewhere closes the popup
  without moving focus, because the user chose where to go. This needs `objc2` and
  `objc2-app-kit` on macOS and `windows` on Windows, at the versions Tauri already uses,
  so they add almost nothing to the build. Hiding Naosu and trusting the system to bring
  back the previous app was simpler but less reliable when several windows are open.
- **Paste:** the correction is put on the clipboard, Cmd+V or Ctrl+V is sent, and the old
  clipboard is put back 300 ms later. Apps read the clipboard at their own pace and give
  no signal when they are done, so restoring too early would paste the old content.
- **Accept keys:** Enter or the Accept button accepts, Esc cancels. Enter acts when it is
  released, because the original app is in front again by then, and a still-held Enter
  would type a new line over the selection.
- **Apps for the M4 check:** only TextEdit on macOS and Notepad on Windows, instead of five
  apps on each system. Naosu is for the owner's own use for now, so problems in other
  apps are found through daily use and fixed as they come up.
- **M5 in two parts:** M5 was about twice the size of M4, so it is split into M5a and
  M5b, each with its own pull request, to keep each one small enough to test step by
  step. The original "done when" check is now M5b's.
- **No Copy button:** the popup has Accept and Dismiss only. Accept covers almost all
  use, and fewer buttons keep the popup simple.
- **Menu bar only on macOS:** Naosu has no Dock icon and is reached through its menu bar
  icon, which shows Settings and Quit. On Windows the same menu is in the system tray.
  The icon is the app icon until M6 makes a proper one.
- **Where settings live:** the API key is in the system keychain under the service
  `io.github.itsmeasaurus.naosu`. The model is in `settings.json` in the app's data
  folder, read and written by the Rust core, so the page needs no extra package.
- **API key in development builds:** `npm run tauri dev` uses `ANTHROPIC_API_KEY` when
  it is set, and the keychain otherwise. The app is not signed, so after each rebuild
  macOS treats it as a new app and would ask again for permission to read the keychain.
- **Hotkey option:** a short list to choose from instead of recording any combination.
  Recording is more work and lets the user pick one that clashes, as Cmd+Shift+Space did
  with Siri; macOS gives no error for such a clash. The choices are Ctrl+Shift with Space
  (the default), Period, Slash or Semicolon. None is used by macOS or Windows themselves.
  Some apps lose a shortcut while Naosu holds it: Period makes text bigger in Word and
  focuses the breadcrumbs in VS Code on Windows, and Semicolon inserts the time in Excel.
  Alt is left out, because Windows apps open their menu bar when Naosu releases a held
  Alt in software before the copy.
- **A taken hotkey:** Naosu claims the hotkey after it has started, not during start-up,
  because the plugin stops the whole app when another program already holds the hotkey.
  Naosu then keeps running and the setup guide asks for another hotkey. On Windows,
  choosing one that is taken shows an error and keeps the old one.
- **Setup guide:** shown at the top of the settings window while a step is missing: an
  API key, the Accessibility permission (macOS only) and a working hotkey. The settings
  window opens by itself at start-up when a step is missing, and checks the steps again
  each time the user comes back to it.
- **Launch at startup:** off until the user turns it on in Settings, because starting
  with the computer should be the user's choice.
- **Icon:** a red hanko seal with the kanji 直 ("nao", from 直す, "to fix") on cream
  paper, for a Japanese touch that matches the name. It is drawn from simple strokes as
  `src-tauri/icons/app-icon.svg`, so no font is needed, and `npx tauri icon` makes every
  size from it. The macOS menu bar uses a one-colour 直, `tray-icon.svg`, as a template
  image, so macOS colours it to suit the menu bar. The Windows tray uses the app icon. A
  blue icon with a check mark was tried first; in Japan a check mark can mean "wrong".
- **Installers:** Apple silicon only on macOS, because Intel Macs are not needed for now.
  On Windows a setup `.exe` (NSIS) instead of `.msi`, because it installs for the current
  user without administrator rights.
- **Releases:** pushing a tag such as `v0.1.0` builds both installers and publishes the
  release. The release is created as a draft and only made public once both installers
  are attached. The tag must match the version in `package.json` and `Cargo.toml`;
  `tauri.conf.json` reads its version from `package.json`.
- **Ad-hoc signing on macOS:** the app is signed with `-`, which costs nothing and needs
  no account. Without any signature, macOS calls a downloaded app damaged and offers no
  way to open it; with it, the user can choose Open Anyway. Real signing is still a later
  decision.
- **App identifier:** `io.github.itsmeasaurus.naosu`, based on the GitHub repository,
  because there is no domain for the project.

## 7. Testing

- **Unit tests (automatic):** the checking engine — prompt building, response
  validation, diff, error handling. A fake provider is used, so no API key and no
  network are needed. These run on every pull request.
- **Rust tests (automatic):** the small pieces of logic that can run without a
  desktop, such as the clipboard wait-with-timeout logic.
- **Manual checklist (human):** everything that touches the real OS — hotkey, copy,
  paste, focus, permissions. A checklist file (`docs/manual-tests.md`, created in M2)
  lists the apps and steps, and it is run on Windows and macOS before each milestone
  is merged.
- **CI:** lint, unit tests, and a full build on Windows and macOS for every pull
  request.

## 8. Privacy and security

- The selected text is sent only to the AI provider the user configured. Nothing is
  sent anywhere else.
- The API key lives only in the OS keychain. It is never written to the settings
  file, to logs, or to the repository.
- Naosu does not log the text it checks.
- Tests never use a real API key.

## 9. How we build it with Claude Code

Naosu is built with an AI coding agent doing most of the typing and a human making
the decisions and checking the results. These rules keep that fast and safe.

### The loop for every milestone

1. **Start a fresh session.** The agent reads `CLAUDE.md` and this plan. They are the
   project's memory; chat history is not.
2. **Plan first.** Ask the agent for a short plan for this one milestone (in plan
   mode, so it changes nothing yet). Read it, correct it, then approve it.
3. **Build in small steps** on a branch named after the milestone (for example
   `m1-checking-engine`). Tests are written together with the code.
4. **Let the agent check its own work.** It runs lint, unit tests and the build
   before it says it is finished.
5. **Human test.** Run the manual checklist on a real Windows machine and a real Mac.
   Report problems back with the exact steps and the exact error text.
6. **Review.** Run an agent code review on the diff, then read the diff yourself.
7. **Merge, then update this plan** if anything was decided or changed.

### Rules

- **One milestone, one branch, one pull request.** Small diffs are easy to review and
  easy to undo.
- **Every task has a "done when" check.** An agent without a clear finish line either
  stops too early or keeps adding things.
- **Give the agent a way to verify.** Anything it can test itself (the checking
  engine) it should test itself. Anything it cannot (hotkeys, focus, paste on a real
  desktop) goes on the manual checklist. Code is structured so that as much as
  possible falls in the first group.
- **Keep `CLAUDE.md` short and current.** It holds the commands to run, the folder
  layout, the conventions, and the "never do this" list. When the agent makes the
  same mistake twice, add one line there.
- **Decisions are written down.** New dependencies and design changes go into this
  plan, with the reason. The agent proposes; the human decides.
- **No secrets in the repository.** The agent works with the fake provider. Real-key
  checks are run by the human.
- **Read the Rust carefully.** It is the part of the code with the most power over
  the system (key presses, clipboard, keychain), and it is the smallest, so reading
  all of it is realistic.
- **The agent says what it did not verify.** "Builds and unit tests pass; paste was
  not tested on a real desktop" is a good report. "Done" is not.

### Where the agent runs

- **Cloud session:** good for M1 (pure JavaScript), documentation, reviews, and CI
  work. It cannot open a Windows or macOS window.
- **Local Claude Code on the Windows or Mac machine:** best for M2 to M6, because the
  agent can run `npm run tauri dev` and see real build errors from that system.
