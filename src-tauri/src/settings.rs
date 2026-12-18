use std::thread;

use tauri::{AppHandle, Manager, Runtime, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_store::{JsonValue, StoreExt};

const KEYCHAIN_SERVICE: &str = "io.github.itsmeasaurus.naosu";
const KEYCHAIN_ACCOUNT: &str = "anthropic-api-key";
const STORE_FILE: &str = "settings.json";
const MODEL: &str = "model";
const WINDOW: &str = "settings";
const KEY_PAGE: &str = "https://console.anthropic.com/settings/keys";

// Development builds prefer the environment: an unsigned build looks like a new app to the
// macOS Keychain after every rebuild, so reading the keychain would ask for permission each
// time.
#[tauri::command(async)]
pub fn api_key() -> Result<Option<String>, String> {
    if cfg!(debug_assertions)
        && let Ok(key) = std::env::var("ANTHROPIC_API_KEY")
    {
        return Ok(Some(key));
    }
    saved_api_key()
}

#[tauri::command(async)]
pub fn has_saved_api_key() -> Result<bool, String> {
    saved_api_key().map(|key| key.is_some())
}

#[tauri::command(async)]
pub fn open_key_page<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    app.opener()
        .open_url(KEY_PAGE, None::<&str>)
        .map_err(|error| error.to_string())
}

#[tauri::command(async)]
pub fn save_api_key(key: String) -> Result<(), String> {
    key_entry()?
        .set_password(&key)
        .map_err(|error| error.to_string())
}

#[tauri::command(async)]
pub fn remove_api_key() -> Result<(), String> {
    match key_entry()?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}

#[tauri::command]
pub fn model<R: Runtime>(app: AppHandle<R>) -> Result<Option<String>, String> {
    stored_text(&app, MODEL)
}

#[tauri::command]
pub fn save_model<R: Runtime>(app: AppHandle<R>, model: String) -> Result<(), String> {
    store_text(&app, MODEL, &model)
}

pub fn stored_text<R: Runtime>(app: &AppHandle<R>, name: &str) -> Result<Option<String>, String> {
    let store = app.store(STORE_FILE).map_err(|error| error.to_string())?;
    Ok(store
        .get(name)
        .and_then(|value| value.as_str().map(String::from)))
}

pub fn store_text<R: Runtime>(app: &AppHandle<R>, name: &str, value: &str) -> Result<(), String> {
    let store = app.store(STORE_FILE).map_err(|error| error.to_string())?;
    store.set(name, JsonValue::String(value.to_string()));
    store.save().map_err(|error| error.to_string())
}

pub fn open_window<R: Runtime>(app: &AppHandle<R>) {
    let app = app.clone();
    // Building a window from a menu handler can deadlock on Windows, so it is built from
    // another thread.
    thread::spawn(move || {
        if let Err(error) = show_window(&app) {
            eprintln!("Naosu: could not open the settings window: {error}");
        }
    });
}

fn show_window<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let window = match app.get_webview_window(WINDOW) {
        Some(window) => window,
        None => WebviewWindowBuilder::new(app, WINDOW, WebviewUrl::App("settings.html".into()))
            .title("Naosu Settings")
            .inner_size(480.0, 640.0)
            .resizable(false)
            .build()?,
    };
    window.unminimize()?;
    window.show()?;
    window.set_focus()
}

fn saved_api_key() -> Result<Option<String>, String> {
    match key_entry()?.get_password() {
        Ok(key) => Ok(Some(key)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

fn key_entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT).map_err(|error| error.to_string())
}
