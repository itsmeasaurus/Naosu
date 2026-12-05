use std::thread;
use std::time::Duration;

use crate::clipboard::Clipboard;

// Apps read the clipboard some time after the paste keys arrive, and nothing tells us when
// they have finished, so the old clipboard is only put back after this pause.
pub const PASTE_SETTLE: Duration = Duration::from_millis(300);

pub fn paste_text<C: Clipboard>(
    clipboard: &C,
    text: &str,
    return_focus: impl FnOnce() -> Result<(), String>,
    send_paste: impl FnOnce() -> Result<(), String>,
    settle: Duration,
) -> Result<(), String> {
    return_focus()?;
    let saved = clipboard.snapshot();
    let result = clipboard
        .write_text(text)
        .map_err(|error| format!("could not put the correction on the clipboard: {error}"))
        .and_then(|()| {
            send_paste().map_err(|error| format!("could not send the paste keys: {error}"))
        });
    if result.is_ok() {
        thread::sleep(settle);
    }
    clipboard.restore(saved);
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::{Cell, RefCell};

    struct FakeClipboard {
        content: RefCell<Option<String>>,
        write_fails: Cell<bool>,
    }

    impl FakeClipboard {
        fn holding(text: Option<&str>) -> Self {
            FakeClipboard {
                content: RefCell::new(text.map(String::from)),
                write_fails: Cell::new(false),
            }
        }

        fn content(&self) -> Option<String> {
            self.content.borrow().clone()
        }
    }

    impl Clipboard for FakeClipboard {
        type Snapshot = Option<String>;

        fn snapshot(&self) -> Option<String> {
            self.content()
        }

        fn clear(&self) {
            *self.content.borrow_mut() = None;
        }

        fn write_text(&self, text: &str) -> Result<(), String> {
            if self.write_fails.get() {
                return Err("clipboard is locked".to_string());
            }
            *self.content.borrow_mut() = Some(text.to_string());
            Ok(())
        }

        fn read_text(&self) -> Option<String> {
            self.content()
        }

        fn restore(&self, snapshot: Option<String>) {
            *self.content.borrow_mut() = snapshot;
        }
    }

    const NO_WAIT: Duration = Duration::ZERO;

    #[test]
    fn pastes_the_correction_and_restores_the_old_clipboard() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let pasted = RefCell::new(None);
        let result = paste_text(
            &clipboard,
            "I have an apple.",
            || Ok(()),
            || {
                *pasted.borrow_mut() = clipboard.read_text();
                Ok(())
            },
            NO_WAIT,
        );
        assert_eq!(result, Ok(()));
        assert_eq!(pasted.into_inner(), Some("I have an apple.".to_string()));
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn returns_focus_before_touching_the_clipboard() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let clipboard_when_focused = RefCell::new(None);
        paste_text(
            &clipboard,
            "new",
            || {
                *clipboard_when_focused.borrow_mut() = clipboard.read_text();
                Ok(())
            },
            || Ok(()),
            NO_WAIT,
        )
        .unwrap();
        assert_eq!(clipboard_when_focused.into_inner(), Some("old".to_string()));
    }

    #[test]
    fn does_not_paste_when_focus_cannot_be_returned() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let pasted = Cell::new(false);
        let result = paste_text(
            &clipboard,
            "new",
            || Err("app quit".to_string()),
            || {
                pasted.set(true);
                Ok(())
            },
            NO_WAIT,
        );
        assert_eq!(result, Err("app quit".to_string()));
        assert!(!pasted.get());
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn does_not_paste_when_the_clipboard_cannot_be_written() {
        let clipboard = FakeClipboard::holding(Some("old"));
        clipboard.write_fails.set(true);
        let pasted = Cell::new(false);
        let result = paste_text(
            &clipboard,
            "new",
            || Ok(()),
            || {
                pasted.set(true);
                Ok(())
            },
            NO_WAIT,
        );
        assert!(result.is_err());
        assert!(!pasted.get());
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn restores_the_clipboard_when_the_paste_keys_fail() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let result = paste_text(
            &clipboard,
            "new",
            || Ok(()),
            || Err("no permission".to_string()),
            NO_WAIT,
        );
        assert_eq!(
            result,
            Err("could not send the paste keys: no permission".to_string())
        );
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn restores_an_empty_clipboard_as_empty() {
        let clipboard = FakeClipboard::holding(None);
        paste_text(&clipboard, "new", || Ok(()), || Ok(()), NO_WAIT).unwrap();
        assert_eq!(clipboard.content(), None);
    }
}
