use enigo::{Direction, Enigo, Key, Keyboard, Settings};

#[cfg(target_os = "macos")]
const COPY_MODIFIER: Key = Key::Meta;
#[cfg(not(target_os = "macos"))]
const COPY_MODIFIER: Key = Key::Control;

#[cfg(target_os = "windows")]
const COPY_KEY: Key = Key::C;
#[cfg(not(target_os = "windows"))]
const COPY_KEY: Key = Key::Unicode('c');

pub fn send_copy() -> Result<(), String> {
    let mut enigo = Enigo::new(&Settings::default()).map_err(|error| error.to_string())?;
    release_held_modifiers(&mut enigo)?;
    enigo
        .key(COPY_MODIFIER, Direction::Press)
        .and_then(|()| enigo.key(COPY_KEY, Direction::Click))
        .and_then(|()| enigo.key(COPY_MODIFIER, Direction::Release))
        .map_err(|error| error.to_string())
}

// The user may still be holding the hotkey's Ctrl and Shift. Windows would add them to our
// Ctrl+C and send Ctrl+Shift+C. On macOS enigo already ignores physically held keys.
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
