mod apply;
mod capture;
mod clipboard;
mod focus;
mod hotkey;
mod keys;
mod placement;
mod settings;
mod setup;
mod tray;

use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::thread;

use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Runtime, State, WebviewWindow,
    window::Monitor,
};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_global_shortcut::ShortcutState;

use crate::capture::CaptureError;
use crate::clipboard::SystemClipboard;
use crate::focus::FrontApp;
use crate::placement::{Area, Point, Size};

const POPUP: &str = "popup";
const CURSOR_GAP: f64 = 12.0;
const POPUP_MAX_HEIGHT: f64 = 400.0;

// Capture and paste both borrow the clipboard, so only one of them may run at a time.
static BUSY: AtomicBool = AtomicBool::new(false);

#[derive(Default)]
struct PopupAnchor(Mutex<Option<PhysicalPosition<f64>>>);

#[derive(Default)]
struct OriginalApp(Mutex<Option<FrontApp>>);

impl OriginalApp {
    fn set(&self, app: Option<FrontApp>) {
        if let Ok(mut original) = self.0.lock() {
            *original = app;
        }
    }

    fn take(&self) -> Option<FrontApp> {
        self.0.lock().ok().and_then(|mut original| original.take())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(PopupAnchor::default())
        .manage(OriginalApp::default())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .plugin(
            // The hotkey is claimed after start-up, not here: a hotkey that another program
            // already holds would make the plugin stop the whole app from starting.
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    // Acting on release, not press: if the hotkey's last key were still held
                    // down after we release the modifiers in software, its key repeat would
                    // type over the selection.
                    if event.state == ShortcutState::Released {
                        on_hotkey(app.clone());
                    }
                })
                .build(),
        )
        .setup(|app| {
            // Naosu lives in the menu bar only, with no Dock icon.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            tray::create(app.handle())?;
            let app = app.handle().clone();
            thread::spawn(move || setup::start(&app));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            settings::api_key,
            settings::has_saved_api_key,
            settings::open_key_page,
            settings::save_api_key,
            settings::remove_api_key,
            settings::model,
            settings::save_model,
            hotkey::hotkey_choices,
            hotkey::hotkey,
            hotkey::hotkey_works,
            hotkey::set_hotkey,
            setup::can_send_keys,
            setup::open_accessibility_settings,
            setup::launch_at_startup,
            setup::set_launch_at_startup,
            fit_popup,
            accept_correction,
            close_popup
        ])
        .run(tauri::generate_context!())
        .expect("error while running Naosu");
}

#[tauri::command]
fn fit_popup<R: Runtime>(
    window: WebviewWindow<R>,
    anchor: State<'_, PopupAnchor>,
    content_height: f64,
) -> Result<(), String> {
    let cursor = *anchor.0.lock().map_err(|error| error.to_string())?;
    resize_and_place(&window, cursor, content_height).map_err(|error| error.to_string())
}

// The popup is placed again from the saved cursor point after every resize, never from the
// window's own position: on macOS a resize keeps the bottom edge fixed, and the position
// can still be the one from the previous time the popup was open.
fn resize_and_place<R: Runtime>(
    window: &WebviewWindow<R>,
    cursor: Option<PhysicalPosition<f64>>,
    content_height: f64,
) -> tauri::Result<()> {
    let scale = window.scale_factor()?;
    let width = window.outer_size()?.width;
    let height = (content_height.min(POPUP_MAX_HEIGHT) * scale).round() as u32;
    window.set_size(PhysicalSize::new(width, height))?;
    let Some(cursor) = cursor else {
        return Ok(());
    };
    let Some(monitor) = window.monitor_from_point(cursor.x, cursor.y)? else {
        return Ok(());
    };
    let position = placement::popup_position(
        Point {
            x: cursor.x.round() as i32,
            y: cursor.y.round() as i32,
        },
        Size {
            width: width as i32,
            height: height as i32,
        },
        work_area(&monitor),
        (CURSOR_GAP * monitor.scale_factor()).round() as i32,
    );
    window.set_position(PhysicalPosition::new(position.x, position.y))
}

#[tauri::command]
fn accept_correction<R: Runtime>(
    app: AppHandle<R>,
    window: WebviewWindow<R>,
    original: State<'_, OriginalApp>,
    text: String,
) -> Result<(), String> {
    let original = original
        .take()
        .ok_or("the app that held the selection is not known")?;
    window.hide().map_err(|error| error.to_string())?;
    if BUSY.swap(true, Ordering::AcqRel) {
        return Err("Naosu is still busy with the last request".to_string());
    }
    // Waiting for the original app and the clipboard blocks, and commands without async run
    // on the main thread, which also has to send the paste keys.
    thread::spawn(move || {
        let clipboard = SystemClipboard(app.clipboard());
        let result = apply::paste_text(
            &clipboard,
            &text,
            || original.bring_back(),
            || send_keys_on_main_thread(&app, keys::send_paste),
            apply::PASTE_SETTLE,
        );
        BUSY.store(false, Ordering::Release);
        if let Err(error) = result {
            eprintln!("Naosu: {error}");
        }
    });
    Ok(())
}

#[tauri::command]
fn close_popup<R: Runtime>(
    window: WebviewWindow<R>,
    original: State<'_, OriginalApp>,
) -> Result<(), String> {
    window.hide().map_err(|error| error.to_string())?;
    if let Some(original) = original.take() {
        original.activate();
    }
    Ok(())
}

fn on_hotkey<R: Runtime>(app: AppHandle<R>) {
    if BUSY.swap(true, Ordering::AcqRel) {
        return;
    }
    app.state::<OriginalApp>().set(FrontApp::current());
    // Reading the clipboard can block, so it must stay off the main thread.
    thread::spawn(move || {
        let clipboard = SystemClipboard(app.clipboard());
        let result = capture::capture_selection(
            &clipboard,
            || send_keys_on_main_thread(&app, keys::send_copy),
            capture::COPY_TIMEOUT,
        );
        BUSY.store(false, Ordering::Release);
        if let Err(error) = &result {
            eprintln!("Naosu: {error}");
        }
        if let Err(error) = open_popup(&app, result) {
            eprintln!("Naosu: could not open the popup: {error}");
        }
    });
}

// enigo reads the keyboard layout on macOS, and that system call must run on the main thread.
fn send_keys_on_main_thread<R: Runtime>(
    app: &AppHandle<R>,
    send_keys: fn() -> Result<(), String>,
) -> Result<(), String> {
    let (sender, receiver) = mpsc::channel();
    app.run_on_main_thread(move || {
        let _ = sender.send(send_keys());
    })
    .map_err(|error| error.to_string())?;
    receiver.recv().map_err(|error| error.to_string())?
}

// The popup is shown by its own page after it has drawn the new state and asked for its
// size, so the previous result never flashes. It is only shown after the copy, because a
// focused popup would receive the copy keys instead of the app that holds the selection.
fn open_popup<R: Runtime>(
    app: &AppHandle<R>,
    capture: Result<String, CaptureError>,
) -> tauri::Result<()> {
    let cursor = app.cursor_position()?;
    if let Ok(mut anchor) = app.state::<PopupAnchor>().0.lock() {
        *anchor = Some(cursor);
    }
    match capture {
        Ok(text) => app.emit_to(POPUP, "check-text", text),
        Err(error) => app.emit_to(POPUP, "capture-failed", error.code()),
    }
}

fn work_area(monitor: &Monitor) -> Area {
    let area = monitor.work_area();
    Area {
        origin: Point {
            x: area.position.x,
            y: area.position.y,
        },
        size: Size {
            width: area.size.width as i32,
            height: area.size.height as i32,
        },
    }
}
