use std::fmt;
use std::thread;
use std::time::{Duration, Instant};

use crate::clipboard::Clipboard;

pub const COPY_TIMEOUT: Duration = Duration::from_millis(1000);
const POLL_INTERVAL: Duration = Duration::from_millis(20);

#[derive(Debug, PartialEq, Eq)]
pub enum CaptureError {
    CopyFailed(String),
    NothingCopied,
}

impl CaptureError {
    pub fn code(&self) -> &'static str {
        match self {
            CaptureError::CopyFailed(_) => "COPY_FAILED",
            CaptureError::NothingCopied => "NOTHING_COPIED",
        }
    }
}

impl fmt::Display for CaptureError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CaptureError::CopyFailed(reason) => write!(f, "could not send the copy keys: {reason}"),
            CaptureError::NothingCopied => write!(f, "nothing was copied; is any text selected?"),
        }
    }
}

pub fn capture_selection<C: Clipboard>(
    clipboard: &C,
    send_copy: impl FnOnce() -> Result<(), String>,
    timeout: Duration,
) -> Result<String, CaptureError> {
    let saved = clipboard.snapshot();
    // Clearing first is how we tell a fresh copy apart from text that was already there,
    // including when the selection is the same as the old clipboard text.
    clipboard.clear();
    let result = send_copy()
        .map_err(CaptureError::CopyFailed)
        .and_then(|()| wait_for_text(clipboard, timeout).ok_or(CaptureError::NothingCopied));
    clipboard.restore(saved);
    result
}

fn wait_for_text<C: Clipboard>(clipboard: &C, timeout: Duration) -> Option<String> {
    let deadline = Instant::now() + timeout;
    loop {
        if let Some(text) = clipboard.read_text().filter(|text| !text.is_empty()) {
            return Some(text);
        }
        if Instant::now() >= deadline {
            return None;
        }
        thread::sleep(POLL_INTERVAL);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::{Cell, RefCell};

    struct FakeClipboard {
        content: RefCell<Option<String>>,
        pending_copy: RefCell<Option<String>>,
        reads_until_copy_lands: Cell<u32>,
    }

    impl FakeClipboard {
        fn holding(text: Option<&str>) -> Self {
            FakeClipboard {
                content: RefCell::new(text.map(String::from)),
                pending_copy: RefCell::new(None),
                reads_until_copy_lands: Cell::new(0),
            }
        }

        fn copy_later(&self, text: &str, reads: u32) {
            *self.pending_copy.borrow_mut() = Some(text.to_string());
            self.reads_until_copy_lands.set(reads);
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
            *self.content.borrow_mut() = Some(text.to_string());
            Ok(())
        }

        fn read_text(&self) -> Option<String> {
            match self.reads_until_copy_lands.get() {
                0 => {
                    if let Some(text) = self.pending_copy.borrow_mut().take() {
                        *self.content.borrow_mut() = Some(text);
                    }
                }
                reads => self.reads_until_copy_lands.set(reads - 1),
            }
            self.content()
        }

        fn restore(&self, snapshot: Option<String>) {
            *self.content.borrow_mut() = snapshot;
        }
    }

    // Tests that expect the copy to land return as soon as it does, so a long timeout costs
    // nothing, and keeps a slow, busy test machine from running out of time.
    const PLENTY_OF_TIME: Duration = Duration::from_secs(5);

    #[test]
    fn returns_the_copied_text_and_restores_the_old_clipboard() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let result = capture_selection(
            &clipboard,
            || {
                clipboard.copy_later("I has a apple.", 0);
                Ok(())
            },
            PLENTY_OF_TIME,
        );
        assert_eq!(result, Ok("I has a apple.".to_string()));
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn waits_for_a_copy_that_lands_late() {
        let clipboard = FakeClipboard::holding(None);
        let result = capture_selection(
            &clipboard,
            || {
                clipboard.copy_later("slow app", 3);
                Ok(())
            },
            PLENTY_OF_TIME,
        );
        assert_eq!(result, Ok("slow app".to_string()));
    }

    #[test]
    fn captures_a_selection_equal_to_the_old_clipboard_text() {
        let clipboard = FakeClipboard::holding(Some("same"));
        let result = capture_selection(
            &clipboard,
            || {
                clipboard.copy_later("same", 0);
                Ok(())
            },
            PLENTY_OF_TIME,
        );
        assert_eq!(result, Ok("same".to_string()));
    }

    #[test]
    fn reports_nothing_copied_after_the_timeout_and_still_restores() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let started = Instant::now();
        let result = capture_selection(&clipboard, || Ok(()), Duration::from_millis(50));
        assert_eq!(result, Err(CaptureError::NothingCopied));
        assert!(started.elapsed() >= Duration::from_millis(50));
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn treats_copied_empty_text_as_nothing_copied() {
        let clipboard = FakeClipboard::holding(None);
        let result = capture_selection(
            &clipboard,
            || {
                clipboard.copy_later("", 0);
                Ok(())
            },
            Duration::from_millis(50),
        );
        assert_eq!(result, Err(CaptureError::NothingCopied));
    }

    #[test]
    fn reports_a_failed_key_press_and_still_restores() {
        let clipboard = FakeClipboard::holding(Some("old"));
        let result = capture_selection(
            &clipboard,
            || Err("no permission".to_string()),
            PLENTY_OF_TIME,
        );
        assert_eq!(
            result,
            Err(CaptureError::CopyFailed("no permission".to_string()))
        );
        assert_eq!(clipboard.content(), Some("old".to_string()));
    }

    #[test]
    fn restores_an_empty_clipboard_as_empty() {
        let clipboard = FakeClipboard::holding(None);
        let result = capture_selection(
            &clipboard,
            || {
                clipboard.copy_later("text", 0);
                Ok(())
            },
            PLENTY_OF_TIME,
        );
        assert_eq!(result, Ok("text".to_string()));
        assert_eq!(clipboard.content(), None);
    }
}
