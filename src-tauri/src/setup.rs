use tauri::{AppHandle, Runtime};
use tauri_plugin_autostart::ManagerExt;

use crate::{hotkey, settings};

#[cfg(target_os = "macos")]
const ACCESSIBILITY_PAGE: &str =
    "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility";

// Runs off the main thread: claiming the hotkey waits for the main thread, which is still
// busy starting the app at this point.
pub fn start<R: Runtime>(app: &AppHandle<R>) {
    hotkey::register_chosen(app);
    let has_key = settings::has_saved_api_key().unwrap_or(false);
    if !has_key || !can_send_keys() || !hotkey::works(app) {
        settings::open_window(app);
    }
}

#[tauri::command]
pub fn can_send_keys() -> bool {
    platform::can_send_keys()
}

#[cfg(target_os = "macos")]
#[tauri::command(async)]
pub fn open_accessibility_settings<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_url(ACCESSIBILITY_PAGE, None::<&str>)
        .map_err(|error| error.to_string())
}

#[cfg(not(target_os = "macos"))]
#[tauri::command]
pub fn open_accessibility_settings() -> Result<(), String> {
    Err("only macOS has Accessibility settings".to_string())
}

#[tauri::command]
pub fn launch_at_startup<R: Runtime>(app: AppHandle<R>) -> Result<bool, String> {
    app.autolaunch()
        .is_enabled()
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn set_launch_at_startup<R: Runtime>(app: AppHandle<R>, enabled: bool) -> Result<(), String> {
    let autolaunch = app.autolaunch();
    let result = if enabled {
        autolaunch.enable()
    } else {
        autolaunch.disable()
    };
    result.map_err(|error| error.to_string())
}

#[cfg(target_os = "macos")]
mod platform {
    #[link(name = "ApplicationServices", kind = "framework")]
    unsafe extern "C" {
        fn AXIsProcessTrusted() -> u8;
    }

    pub fn can_send_keys() -> bool {
        unsafe { AXIsProcessTrusted() != 0 }
    }
}

#[cfg(not(target_os = "macos"))]
mod platform {
    pub fn can_send_keys() -> bool {
        true
    }
}
