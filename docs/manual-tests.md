# Manual tests

These checks need a real desktop, so they cannot run in CI. Run them on Windows and on
macOS before a milestone is merged. Write down the exact steps and the exact error text
for anything that fails.

## Setup

1. Run `npm run tauri dev` from a terminal. For a real correction, start it as
   `ANTHROPIC_API_KEY=your-key npm run tauri dev`.
2. macOS only: the first time, allow the terminal app in System Settings, Privacy and
   Security, Accessibility. Restart `npm run tauri dev` after allowing it.

The hotkey is Ctrl+Shift+Space on both Windows and macOS.

## M2: hotkey and capture

Use Notepad on Windows and TextEdit on macOS.

| # | Steps | Expected |
|---|---|---|
| 1 | Copy the word `before`. Select `I has a apple.` in the editor. Press the hotkey. | The popup opens for the sentence. Pasting afterwards gives `before`. |
| 2 | Select some text and press the hotkey, but keep holding the modifier keys for a second before letting go. | Same as test 1. No other shortcut runs in the editor. |
| 3 | Click in the editor so that nothing is selected. Press the hotkey. | After about one second the popup says "Nothing was selected. Select some text and try again." The clipboard is unchanged. |
| 4 | Copy the selected text itself. Then press the hotkey with the same text still selected. | The text is captured, and pasting afterwards gives the same text. |
| 5 | Take a screenshot to the clipboard. Select text and press the hotkey. | The text is captured, and pasting into an image app afterwards gives the screenshot. |
| 6 | Press the hotkey several times quickly with text selected. | The selection is never replaced and the old clipboard is still there. |
| 7 | Select text and press the hotkey. | The selection in the editor is unchanged and no space was typed. |

## M3: popup

Put the mouse pointer at the end of the selection before pressing the hotkey.

| # | Steps | Expected |
|---|---|---|
| 1 | Start the app without a key. Select text and press the hotkey. | A short popup opens just below and to the right of the pointer, saying "No API key was given." |
| 2 | Press Esc. | The popup closes. |
| 3 | Open the popup again, then click in the editor. | The popup closes. |
| 4 | Press the hotkey twice at different places on the screen, closing the popup in between. | The popup opens next to the pointer each time, not where it was before. |
| 5 | Press the hotkey with the pointer near the bottom and near the right edge of the screen. | The popup stays fully on the screen. |
| 6 | Start the app with a real key. Select `I has a apple.` and press the hotkey. | "Checking…" shows at once. Then the popup shows `I have an apple.` with the new words highlighted, and a list of changes with reasons. It stays in the same place as it grows. |
| 7 | With a real key, select a sentence with no mistakes and press the hotkey. | The popup says "No mistakes found." |
| 8 | Check the popup in both light and dark mode. | Text and highlights are readable in both. |

## M4: apply

These tests need a real key. Before each test, copy the word `before`, so you can check
that the old clipboard comes back.

Run tests 1 to 6 in TextEdit on macOS and Notepad on Windows.

| # | Steps | Expected |
|---|---|---|
| 1 | Select `I has a apple.` and press the hotkey. When the correction shows, press Enter. | The popup closes, the editor is in front again, and the sentence becomes `I have an apple.`. Pasting afterwards gives `before`. |
| 2 | Do the same, but click the Accept button. | Same as test 1. |
| 3 | Select `I has a apple.`, press the hotkey, then hold Enter for a second before letting go. | The sentence is replaced once, and no new line is added. |
| 4 | Select `I has a apple.`, press the hotkey, then press Esc. | The popup closes, the editor is in front again, and the selection is unchanged. Typing goes into the editor. |
| 5 | Select `I has a apple.`, press the hotkey, then click somewhere in the editor. | The popup closes and nothing is pasted. |
| 6 | Select a sentence with no mistakes and press the hotkey. Press Enter. | Nothing happens; the popup still says "No mistakes found." Esc closes it. |

Other apps are checked through daily use. When the paste goes wrong in one, write down
the app and what happened.

## M5a: settings and tray

Start the app with plain `npm run tauri dev`, without `ANTHROPIC_API_KEY`, so that the
key comes from the keychain. On macOS, if a window asks whether Naosu may use the
keychain, choose Always Allow. It can ask again after each rebuild, because the app is
not signed.

| # | Steps | Expected |
|---|---|---|
| 1 | Start the app. | No Dock icon on macOS. A Naosu icon appears in the menu bar on macOS, or in the system tray on Windows. |
| 2 | Click the icon (right-click on Windows) and choose Settings. | The settings window opens in front of other windows. Choosing Settings again while it is open brings the same window to the front. |
| 3 | With no key saved, select text and press the hotkey. | The popup says "No API key is saved. Open Settings from the Naosu icon in the menu bar or system tray." |
| 4 | Paste your key into the key field with Cmd+V or Ctrl+V, and click Save. | "Key saved." shows, the field is emptied, and the status says a key is saved. |
| 5 | Select `I has a apple.` and press the hotkey. | A real correction shows. |
| 6 | Quit Naosu from its icon, start it again, and repeat test 5. | A real correction shows, so the key was kept. |
| 7 | Set the model to `claude-nope`, click Save, then repeat test 5. | The popup shows an error from the AI provider. |
| 8 | Set the model back to `claude-haiku-5-5`, click Save, restart the app, and open Settings. | The model field shows `claude-haiku-5-5`, and test 5 works again. |
| 9 | Click "Remove the saved key", then repeat test 3. | The status says no key is saved, and the popup says no API key is saved. |
