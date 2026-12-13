use enigo::{Direction, Enigo, Key, Keyboard, Settings};

#[cfg(target_os = "macos")]
const SHORTCUT_MODIFIER: Key = Key::Meta;
#[cfg(not(target_os = "macos"))]
const SHORTCUT_MODIFIER: Key = Key::Control;

#[cfg(target_os = "windows")]
const COPY_KEY: Key = Key::C;
#[cfg(not(target_os = "windows"))]
const COPY_KEY: Key = Key::Unicode('c');

#[cfg(target_os = "windows")]
const PASTE_KEY: Key = Key::V;
#[cfg(not(target_os = "windows"))]
const PASTE_KEY: Key = Key::Unicode('v');

pub fn send_copy() -> Result<(), String> {
    send_shortcut(COPY_KEY)
}

pub fn send_paste() -> Result<(), String> {
    send_shortcut(PASTE_KEY)
}

fn send_shortcut(key: Key) -> Result<(), String> {
    let mut enigo = Enigo::new(&Settings::default()).map_err(|error| error.to_string())?;
    release_held_modifiers(&mut enigo)?;
    enigo
        .key(SHORTCUT_MODIFIER, Direction::Press)
        .and_then(|()| enigo.key(key, Direction::Click))
        .and_then(|()| enigo.key(SHORTCUT_MODIFIER, Direction::Release))
        .map_err(|error| error.to_string())
}

// The user may still be holding the hotkey's Ctrl and Shift. Windows would add them to our
// shortcut, sending Ctrl+Shift+C instead of Ctrl+C. On macOS enigo already ignores keys
// that are physically held.
#[cfg(target_os = "windows")]
fn release_held_modifiers(enigo: &mut Enigo) -> Result<(), String> {
    for key in [Key::LShift, Key::RShift, Key::LControl, Key::RControl] {
        enigo
            .key(key, Direction::Release)
            .map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[cfg(not(target_os = "windows"))]
fn release_held_modifiers(_enigo: &mut Enigo) -> Result<(), String> {
    Ok(())
}
