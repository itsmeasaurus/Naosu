use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Runtime};

use crate::settings;

const SETTINGS: &str = "settings";
const QUIT: &str = "quit";

pub fn create<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let settings_item = MenuItem::with_id(app, SETTINGS, "Settings…", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, QUIT, "Quit Naosu", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&settings_item, &quit_item])?;
    let tray = TrayIconBuilder::new()
        .tooltip("Naosu")
        .menu(&menu)
        .on_menu_event(|app, event| match event.id().as_ref() {
            SETTINGS => settings::open_window(app),
            QUIT => app.exit(0),
            _ => {}
        });
    with_icon(app, tray).build(app)?;
    Ok(())
}

// The macOS menu bar draws a one-colour template icon in the colour that suits the menu bar,
// as other menu bar apps do.
#[cfg(target_os = "macos")]
fn with_icon<R: Runtime>(_app: &AppHandle<R>, tray: TrayIconBuilder<R>) -> TrayIconBuilder<R> {
    tray.icon_templated(tauri::include_image!("icons/tray-icon.png"))
}

#[cfg(not(target_os = "macos"))]
fn with_icon<R: Runtime>(app: &AppHandle<R>, tray: TrayIconBuilder<R>) -> TrayIconBuilder<R> {
    match app.default_window_icon() {
        Some(icon) => tray.icon(icon.clone()),
        None => tray,
    }
}
