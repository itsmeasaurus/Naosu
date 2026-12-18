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
    let mut tray = TrayIconBuilder::new()
        .tooltip("Naosu")
        .menu(&menu)
        .on_menu_event(|app, event| match event.id().as_ref() {
            SETTINGS => settings::open_window(app),
            QUIT => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}
