use tauri::{AppHandle, Runtime};
use tauri_plugin_global_shortcut::GlobalShortcutExt;

use crate::settings;

const SETTING: &str = "hotkey";

// Every choice is Ctrl+Shift and one key. Alt is left out because Windows apps open their
// menu bar when the held Alt is released in software before the copy. macOS gives no
// error when a hotkey clashes with one of its own, so only checked combinations are offered.
pub const CHOICES: [&str; 4] = [
    "Control+Shift+Space",
    "Control+Shift+Period",
    "Control+Shift+Slash",
    "Control+Shift+Semicolon",
];

pub fn register_chosen<R: Runtime>(app: &AppHandle<R>) {
    let hotkey = chosen(app);
    if let Err(error) = app.global_shortcut().register(hotkey) {
        eprintln!("Naosu: could not claim the hotkey {hotkey}: {error}");
    }
}

pub fn works<R: Runtime>(app: &AppHandle<R>) -> bool {
    app.global_shortcut().is_registered(chosen(app))
}

#[tauri::command]
pub fn hotkey_choices() -> Vec<&'static str> {
    CHOICES.to_vec()
}

#[tauri::command]
pub fn hotkey<R: Runtime>(app: AppHandle<R>) -> &'static str {
    chosen(&app)
}

#[tauri::command]
pub fn hotkey_works<R: Runtime>(app: AppHandle<R>) -> bool {
    works(&app)
}

// Claiming a hotkey waits for the main thread, so this command must not run on it.
#[tauri::command(async)]
pub fn set_hotkey<R: Runtime>(app: AppHandle<R>, hotkey: String) -> Result<(), String> {
    let new = CHOICES
        .into_iter()
        .find(|choice| *choice == hotkey)
        .ok_or("that hotkey is not one of the choices")?;
    let old = chosen(&app);
    let shortcuts = app.global_shortcut();
    let old_works = shortcuts.is_registered(old);
    if new != old || !old_works {
        if old_works {
            shortcuts
                .unregister(old)
                .map_err(|error| error.to_string())?;
        }
        if let Err(error) = shortcuts.register(new) {
            if old_works {
                let _ = shortcuts.register(old);
            }
            return Err(error.to_string());
        }
    }
    settings::store_text(&app, SETTING, new)
}

fn chosen<R: Runtime>(app: &AppHandle<R>) -> &'static str {
    choice(
        settings::stored_text(app, SETTING)
            .ok()
            .flatten()
            .as_deref(),
    )
}

fn choice(saved: Option<&str>) -> &'static str {
    saved
        .and_then(|saved| CHOICES.into_iter().find(|choice| *choice == saved))
        .unwrap_or(CHOICES[0])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_the_saved_choice() {
        assert_eq!(choice(Some("Control+Shift+Slash")), "Control+Shift+Slash");
    }

    #[test]
    fn uses_the_first_choice_when_nothing_is_saved() {
        assert_eq!(choice(None), "Control+Shift+Space");
    }

    #[test]
    fn uses_the_first_choice_when_the_saved_one_is_no_longer_offered() {
        assert_eq!(choice(Some("Super+Shift+Space")), "Control+Shift+Space");
    }
}
