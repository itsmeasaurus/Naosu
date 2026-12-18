# Naosu

Naosu fixes the grammar, spelling and punctuation of text you select in any app on macOS
or Windows. Select some text, press a hotkey, and a small popup shows the corrected text,
with each change explained. Press Enter, and the correction replaces your text.

Naosu uses your own Anthropic API key. The text you check is sent only to Anthropic.
Naosu has no server, no account and no tracking.

## Install

Download the installer from the
[latest release](https://github.com/itsmeasaurus/Naosu/releases/latest):

- macOS on Apple silicon: `Naosu_<version>_aarch64.dmg`
- Windows: `Naosu_<version>_x64-setup.exe`

Naosu is not signed with an Apple or Microsoft certificate yet, so both systems warn you
the first time you open it.

### macOS

1. Open the `.dmg` file and drag Naosu into Applications.
2. Open Naosu from Applications. macOS says it cannot check Naosu for malicious software.
   Click Done.
3. Open System Settings, then Privacy and Security. Scroll down and click Open Anyway next
   to the message about Naosu, then confirm.
4. Naosu appears as a check mark icon in the menu bar, and its settings window opens with
   a setup guide. Follow the guide: add your API key, allow Naosu under Accessibility, and
   check that the hotkey works.

### Windows

1. Run the setup `.exe` file. If Windows says "Windows protected your PC", click More info,
   then Run anyway. Naosu installs for your user only and does not need administrator
   rights.
2. Naosu appears in the system tray. If you cannot see it, click the arrow next to the
   tray icons. Its settings window opens with a setup guide. Follow it to add your API key
   and check that the hotkey works.

## Use

1. Select text in any app.
2. Press Ctrl+Shift+Space, or the hotkey you chose in Settings.
3. When the correction shows, press Enter or click Accept to replace your text. Press Esc
   to close the popup without changing anything.

Settings are in the menu of the Naosu icon in the menu bar or system tray.

## Update

Download the new installer and install it over the old version.

On macOS, Naosu may stop copying and pasting after an update, because an unsigned app
looks like a new app to macOS. In System Settings, open Privacy and Security, then
Accessibility, select Naosu, remove it with the minus button, and add it again from
Applications.

## Uninstall

First untick "Start Naosu when you log in" in Settings, then quit Naosu from its icon.

- macOS: move Naosu from Applications to the Bin. Its settings are in
  `~/Library/Application Support/io.github.itsmeasaurus.naosu`, and your API key is in
  Keychain Access under `io.github.itsmeasaurus.naosu`.
- Windows: open Settings, then Apps, then Installed apps, and uninstall Naosu. Your API key
  is in Credential Manager under Windows Credentials, with `io.github.itsmeasaurus.naosu`
  in its name.

## Build from source

You need Node.js 22 and Rust. Then run `npm ci` and `npm run tauri dev`. `CLAUDE.md` lists
the other commands, and `PLAN.md` explains how Naosu is built.
