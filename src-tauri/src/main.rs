// Without this, Windows opens an extra console window next to the app in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    naosu_lib::run();
}
