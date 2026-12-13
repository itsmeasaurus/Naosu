use tauri::Runtime;
use tauri::image::Image;
use tauri_plugin_clipboard_manager::Clipboard as PluginClipboard;

pub trait Clipboard {
    type Snapshot;

    fn snapshot(&self) -> Self::Snapshot;
    fn clear(&self);
    fn write_text(&self, text: &str) -> Result<(), String>;
    fn read_text(&self) -> Option<String>;
    fn restore(&self, snapshot: Self::Snapshot);
}

pub enum Snapshot {
    Text(String),
    Image(Image<'static>),
    Empty,
}

pub struct SystemClipboard<'a, R: Runtime>(pub &'a PluginClipboard<R>);

impl<R: Runtime> Clipboard for SystemClipboard<'_, R> {
    type Snapshot = Snapshot;

    fn snapshot(&self) -> Snapshot {
        if let Ok(text) = self.0.read_text()
            && !text.is_empty()
        {
            return Snapshot::Text(text);
        }
        match self.0.read_image() {
            Ok(image) => Snapshot::Image(image.to_owned()),
            Err(_) => Snapshot::Empty,
        }
    }

    fn clear(&self) {
        if let Err(error) = self.0.clear() {
            eprintln!("Naosu: could not clear the clipboard: {error}");
        }
    }

    fn write_text(&self, text: &str) -> Result<(), String> {
        self.0.write_text(text).map_err(|error| error.to_string())
    }

    fn read_text(&self) -> Option<String> {
        self.0.read_text().ok()
    }

    fn restore(&self, snapshot: Snapshot) {
        let result = match snapshot {
            Snapshot::Text(text) => self.0.write_text(text),
            Snapshot::Image(image) => self.0.write_image(&image),
            Snapshot::Empty => self.0.clear(),
        };
        if let Err(error) = result {
            eprintln!("Naosu: could not restore the clipboard: {error}");
        }
    }
}
