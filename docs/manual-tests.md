# Manual tests

These checks need a real desktop, so they cannot run in CI. Run them on Windows and on
macOS before a milestone is merged. Write down the exact steps and the exact error text
for anything that fails.

## Setup

1. Run `npm run tauri dev` from a terminal and keep the terminal visible. Captured text
   is printed there, in development builds only.
2. macOS only: the first time, allow the terminal app in System Settings, Privacy and
   Security, Accessibility. Restart `npm run tauri dev` after allowing it.

The hotkey is Ctrl+Shift+Space on both Windows and macOS.

## M2: hotkey and capture

Use Notepad on Windows and TextEdit on macOS.

| # | Steps | Expected |
|---|---|---|
| 1 | Copy the word `before`. Select `I has a apple.` in the editor. Press the hotkey. | The terminal prints `Naosu captured: "I has a apple."`. Pasting afterwards gives `before`. |
| 2 | Select some text and press the hotkey, but keep holding the modifier keys for a second before letting go. | Same as test 1. No other shortcut runs in the editor. |
| 3 | Click in the editor so that nothing is selected. Press the hotkey. | The terminal prints `Naosu: nothing was copied; is any text selected?` after about one second. The clipboard is unchanged. |
| 4 | Copy the selected text itself. Then press the hotkey with the same text still selected. | The text is captured, and pasting afterwards gives the same text. |
| 5 | Take a screenshot to the clipboard. Select text and press the hotkey. | The text is captured, and pasting into an image app afterwards gives the screenshot. |
| 6 | Press the hotkey several times quickly with text selected. | Each capture prints the text, or is skipped while one is running. The selection is never replaced and the old clipboard is still there. |
| 7 | Select text and press the hotkey. | The selection in the editor is unchanged and no space was typed. |
