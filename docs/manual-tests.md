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

## M5b: setup

On macOS, while Naosu runs from `npm run tauri dev`, the Accessibility permission belongs
to the terminal app, not to Naosu, so the guide's Accessibility step is about the
terminal.

| # | Steps | Expected |
|---|---|---|
| 1 | In Settings, remove the saved key. Quit Naosu, then start it again. | The settings window opens by itself, with "Set up Naosu" at the top and the key step not done. |
| 2 | Click "Open the Claude Console". | The browser opens the page for creating API keys. |
| 3 | Paste your key in the key field and click Save. | The key step shows "(done)". When every step is done, "Set up Naosu" disappears. |
| 4 | Quit Naosu and start it again. | The settings window does not open by itself. |
| 5 | In Settings, choose Ctrl+Shift+. as the hotkey. | "Hotkey saved." shows. Ctrl+Shift+. opens the popup for selected text, and Ctrl+Shift+Space no longer does. |
| 6 | Quit Naosu, start it again and open Settings. | The hotkey is still Ctrl+Shift+., and it works. Choose Ctrl+Shift+Space again afterwards. |
| 7 | macOS only: turn the terminal app off under Accessibility in System Settings, then restart Naosu. | The settings window opens with the Accessibility step not done. "Open Accessibility settings" opens the right page. After turning the terminal on again and coming back to the settings window, the step shows "(done)". |
| 8 | Windows only: with Ctrl+Shift+Space held by another program, start Naosu. | Naosu starts. The settings window opens and says that another program already uses Ctrl+Shift+Space. Choosing another hotkey makes it work. |
| 9 | Tick "Start Naosu when you log in". Log out and back in. | Naosu starts by itself. Untick it afterwards, because a development build points at the build folder. |

## M6: packaging

These tests use the published installers, not `npm run tauri dev`.

| # | Steps | Expected |
|---|---|---|
| 1 | Push the version tag, for example `v0.1.0`. | The Release workflow passes. The release is public and has a `.dmg` and a setup `.exe`. |
| 2 | macOS: download the `.dmg` and follow the README's install steps. | Naosu opens after Open Anyway. The check mark icon shows in the menu bar, in a colour that suits the menu bar in light and dark mode. |
| 3 | macOS: follow the setup guide, allowing Naosu itself under Accessibility. | Every step shows "(done)". The hotkey and Accept work in TextEdit. |
| 4 | Windows: download the setup `.exe` and follow the README's install steps. | It installs without asking for administrator rights. Naosu shows in the system tray with the new icon. |
| 5 | Windows: follow the setup guide. | Every step shows "(done)". The hotkey and Accept work in Notepad. |
| 6 | On each system, tick "Start Naosu when you log in", log out and back in. | Naosu starts by itself. |
| 7 | On each system, follow the README's uninstall steps. | Naosu is gone and does not start at the next log in. |
