mod capture;
mod clipboard;
mod keys;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::thread;

use tauri::{AppHandle, Runtime};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_global_shortcut::ShortcutState;

use crate::clipboard::SystemClipboard;

const HOTKEY: &str = "Control+Shift+Space";

static CAPTURING: AtomicBool = AtomicBool::new(false);

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_shortcuts([HOTKEY])
                .expect("the hotkey is a valid shortcut")
                .with_handler(|app, _shortcut, event| {
                    // Acting on release, not press: if Space were still held down after we
                    // release the modifiers in software, its key repeat would type a space
                    // over the selection.
                    if event.state == ShortcutState::Released {
                        on_hotkey(app.clone());
                    }
                })
                .build(),
        )
        .run(tauri::generate_context!())
        .expect("error while running Naosu");
}

fn on_hotkey<R: Runtime>(app: AppHandle<R>) {
    if CAPTURING.swap(true, Ordering::AcqRel) {
        return;
    }
    // Reading the clipboard can block, so it must stay off the main thread.
    thread::spawn(move || {
        let clipboard = SystemClipboard(app.clipboard());
        let result = capture::capture_selection(
            &clipboard,
            || send_copy_on_main_thread(&app),
            capture::COPY_TIMEOUT,
        );
        CAPTURING.store(false, Ordering::Release);
        match result {
            Ok(text) => log_captured_text(&text),
            Err(error) => eprintln!("Naosu: {error}"),
        }
    });
}

// enigo reads the keyboard layout on macOS, and that system call must run on the main thread.
fn send_copy_on_main_thread<R: Runtime>(app: &AppHandle<R>) -> Result<(), String> {
    let (sender, receiver) = mpsc::channel();
    app.run_on_main_thread(move || {
        let _ = sender.send(keys::send_copy());
    })
    .map_err(|error| error.to_string())?;
    receiver.recv().map_err(|error| error.to_string())?
}

// Naosu never logs the text it checks. Development builds print it only so the hotkey
// can be tested before the popup exists.
fn log_captured_text(text: &str) {
    if cfg!(debug_assertions) {
        eprintln!("Naosu captured: {text:?}");
    }
}
